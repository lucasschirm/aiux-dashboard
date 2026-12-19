import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-combobox';
const host = (page) => page.locator(HOST);
const input = (page) => host(page).getByRole('combobox', {name: 'Preview as user'});
const listbox = (page) => host(page).getByRole('listbox');
const option = (page, index) => listbox(page).getByRole('option').nth(index);

test('The input is a combobox that starts collapsed with its label', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await expect(input(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(input(page)).toHaveAttribute('aria-autocomplete', 'list');
  await expect(listbox(page)).toBeHidden();
});

test('The list opens at two characters and filters by label and description', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await input(page).fill('m');
  await expect(listbox(page)).toBeHidden();
  await input(page).fill('ma');
  await expect(listbox(page)).toBeVisible();
  await expect(input(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(listbox(page).getByRole('option', {name: /Maya Chen/})).toBeVisible();
  await input(page).fill('ohaddad');
  await expect(listbox(page).getByRole('option')).toHaveCount(1);
  await expect(listbox(page).getByRole('option', {name: /Omar Haddad/})).toBeVisible();
});

test('ArrowDown and ArrowUp move aria-activedescendant and clamp at the ends', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  // "ma" matches Maya Chen, Omar Haddad and Priya Raman.
  await input(page).fill('ma');
  await expect(listbox(page).getByRole('option')).toHaveCount(3);
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('ArrowUp');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowDown');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-2$/);
  await expect(listbox(page).getByRole('option', {name: /Priya Raman/})).toHaveAttribute('aria-selected', 'true');
});

test('ArrowDown opens the list again after Escape closed it', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  await input(page).fill('ma');
  await page.keyboard.press('Escape');
  await expect(listbox(page)).toBeHidden();
  await page.keyboard.press('ArrowDown');
  await expect(listbox(page)).toBeVisible();
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
});

test('Escape closes the list and clears aria-activedescendant', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  await input(page).fill('ma');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('Escape');
  await expect(input(page)).not.toHaveAttribute('aria-activedescendant');
  await expect(input(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(input(page)).toBeFocused();
});

test('Hovering an option makes it the active option', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await input(page).fill('ma');
  await option(page, 1).hover();
  await expect(option(page, 1)).toHaveAttribute('aria-selected', 'true');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-1$/);
});

test('Clicking an option picks it once', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await input(page).fill('ma');
  await listbox(page).getByRole('option', {name: /Omar Haddad/}).click();
  expect(await picks()).toEqual([{value: 'u3'}]);
  await expect(input(page)).toHaveValue('Omar Haddad');
  await expect(listbox(page)).toBeHidden();
});

test('Enter picks the active option once, shows its label and closes the list', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await tabTo(page, input(page));
  await input(page).fill('maya');
  await page.keyboard.press('Enter');
  expect(await picks()).toEqual([{value: 'u2'}]);
  await expect(input(page)).toHaveValue('Maya Chen');
  await expect(listbox(page)).toBeHidden();
  await expect(input(page)).toBeFocused();
});

test('A query with no match shows the no-match message and no options', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--no-match');
  await expect(host(page).getByRole('status')).toHaveText('No matches for "zzz"');
  await expect(listbox(page).getByRole('option')).toHaveCount(0);
});

test('A custom noMatchText replaces the default message', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await setProps(page, {noMatchText: 'Nobody matches that search'});
  await input(page).fill('zzz');
  await expect(host(page).getByRole('status')).toHaveText('Nobody matches that search');
});

test('WithValue shows the selected label in the input', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--with-value');
  await expect(input(page)).toHaveValue('Maya Chen');
});

test('The field shows a visible focus ring when the input has keyboard focus', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  expect(await host(page).locator('.cb-field').evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The active option uses the selected-item colours in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  await input(page).fill('ma');
  await expect(listbox(page).getByRole('option')).toHaveCount(3);
  const activeBg = await option(page, 0).evaluate((el) => getComputedStyle(el).backgroundColor);
  const idleBg = await option(page, 1).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(activeBg).not.toBe(idleBg);
});

test('The Open story shows the option list with avatars', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--open');
  await expect(listbox(page)).toBeVisible();
  await expect(listbox(page).getByRole('option')).toHaveCount(3);
  await expect(host(page).locator('x-2350307-dashboar-dashboard-boilerplate-avatar')).toHaveCount(3);
});

test('Empty options render the label and an input with no list', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--empty');
  await expect(host(page).getByText('Preview as user')).toBeVisible();
  await tabTo(page, input(page));
  await input(page).fill('zz');
  await expect(host(page).getByRole('status')).toHaveText('No matches for "zz"');
});

test('Long text stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--long-text', {width: 320});
  await expect(input(page)).toHaveValue('Alexandra Konstantinopoulou-Richardson from the regional operations team');
  await expectNoOverflow(page, '.cb-field');
});

test('A 240px column at 1280px keeps the field at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default', {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await host(page).locator('.cb-field').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await host(page).locator('.cb-field').boundingBox()).height).toBeLessThan(44);
});

test('The field is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default', {width: 320});
  expect((await host(page).locator('.cb-field').boundingBox()).height).toBeGreaterThanOrEqual(44);
});
