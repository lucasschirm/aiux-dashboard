import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-search-field';
const field = (page) => page.locator(HOST);
const input = (page) => field(page).getByRole('searchbox');

test('The label names the search input', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--default');
  await expect(field(page).getByRole('searchbox', {name: 'Search agents'})).toHaveAttribute('type', 'search');
  await expect(input(page)).toHaveAttribute('maxlength', '200');
});

test('The input takes keyboard focus with a visible ring', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--default');
  await tabTo(page, input(page));
  expect(await input(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Escape clears a non-empty search and fires clear', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--with-value');
  const clears = await captureEvents(page, 'dbp-search-field:clear');
  await input(page).focus();
  await page.keyboard.press('Escape');
  await expect(input(page)).toHaveValue('');
  expect(await clears()).toHaveLength(1);
  await expect(field(page).getByRole('button', {name: 'Clear search'})).toHaveCount(0);
});

test('Escape on an empty search does nothing and fires no clear', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--empty');
  const clears = await captureEvents(page, 'dbp-search-field:clear');
  await input(page).focus();
  await page.keyboard.press('Escape');
  expect(await clears()).toHaveLength(0);
});

test('The clear button empties the field, keeps focus on the input and fires clear', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--with-value');
  const clears = await captureEvents(page, 'dbp-search-field:clear');
  const inputs = await captureEvents(page, 'dbp-search-field:input');
  await field(page).getByRole('button', {name: 'Clear search'}).click();
  await expect(input(page)).toHaveValue('');
  await expect(input(page)).toBeFocused();
  expect(await clears()).toHaveLength(1);
  expect(await inputs()).toEqual([{value: ''}]);
});

test('Debounce emits input once, after the typing pauses', async ({page}) => {
  await page.clock.install();
  await openStory(page, 'components-molecules-search-field--default');
  await setProps(page, {debounce: 300});
  const inputs = await captureEvents(page, 'dbp-search-field:input');
  await input(page).click();
  await input(page).pressSequentially('abcde');
  expect(await inputs()).toHaveLength(0);
  await page.clock.runFor(300);
  expect(await inputs()).toEqual([{value: 'abcde'}]);
});

test('Without debounce every keystroke emits input', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--default');
  const inputs = await captureEvents(page, 'dbp-search-field:input');
  await input(page).pressSequentially('abc');
  expect(await inputs()).toEqual([{value: 'a'}, {value: 'ab'}, {value: 'abc'}]);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--long-text', {width: 320});
  await expectNoOverflow(page, '.aiux-input');
});

test('The input is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--default', {width: 320});
  const box = await input(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('A 240px column at 1280px keeps the input at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-search-field--default', {width: 1280});
  await field(page).evaluate((el) => {
    el.style.width = '240px';
  });
  for (const target of await field(page).locator('.target').all()) {
    expect((await target.boundingBox()).height).toBeGreaterThanOrEqual(20);
    expect((await target.boundingBox()).height).toBeLessThan(44);
  }
});
