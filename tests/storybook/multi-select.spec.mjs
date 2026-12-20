import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-multi-select';
const SHEET = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';
const host = (page) => page.locator(HOST);
const trigger = (page) => host(page).locator('.ms-trigger');
const panel = (page) => page.getByRole('dialog', {name: 'Source system'});
const search = (page) => page.getByRole('searchbox', {name: 'Search Source system'});
const check = (page, name) => page.getByRole('checkbox', {name, exact: true});

test('The trigger shows All, the single selected label, or a count', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await expect(trigger(page)).toHaveText('All');
  await openStory(page, 'components-molecules-multi-select--open');
  await expect(trigger(page)).toHaveText('Billing');
  await openStory(page, 'components-molecules-multi-select--selected');
  await expect(trigger(page)).toHaveText('2 selected');
});

test('Enter opens the popover with the search field focused', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await expect(search(page)).toBeFocused();
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger(page)).toHaveAttribute('aria-haspopup', 'dialog');
});

test('ArrowDown opens the popover from the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await tabTo(page, trigger(page));
  await page.keyboard.press('ArrowDown');
  await expect(panel(page)).toBeVisible();
});

test('Each option shows its count in its accessible name', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await trigger(page).click();
  await expect(check(page, 'Now Learning 2')).toBeVisible();
  await expect(check(page, 'Customer Service 1')).toBeVisible();
});

test('Done emits once with the selection, the trigger shows the count and focus returns to the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await check(page, 'Now Learning 2').check();
  await check(page, 'Billing 2').check();
  expect(await changes()).toEqual([]);
  await page.getByRole('button', {name: 'Done', exact: true}).click();
  await expect(panel(page)).toHaveCount(0);
  expect(await changes()).toEqual([{value: ['now-learning', 'billing']}]);
  await expect(trigger(page)).toHaveText('2 selected');
  await expect(trigger(page)).toBeFocused();
});

test('Clear all empties the draft and Done emits an empty selection', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--open');
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await expect(check(page, 'Billing 2')).toBeChecked();
  await page.getByRole('button', {name: 'Clear all', exact: true}).click();
  await expect(check(page, 'Billing 2')).not.toBeChecked();
  await expect(page.getByRole('button', {name: 'Clear all', exact: true})).toBeDisabled();
  await page.getByRole('button', {name: 'Done', exact: true}).click();
  expect(await changes()).toEqual([{value: []}]);
  await expect(trigger(page)).toHaveText('All');
});

test('Escape discards the draft, emits nothing and returns focus to the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await check(page, 'ITSM 1').check();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
  expect(await changes()).toEqual([]);
  await expect(trigger(page)).toHaveText('All');
});

test('Reopening after a discard starts from the committed value and an empty search', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await trigger(page).click();
  await search(page).fill('bil');
  await check(page, 'Billing 2').check();
  await page.keyboard.press('Escape');
  await trigger(page).click();
  await expect(search(page)).toHaveValue('');
  await expect(check(page, 'Billing 2')).not.toBeChecked();
});

test('The search filters the options by label', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await trigger(page).click();
  await search(page).fill('bil');
  await expect(page.getByRole('checkbox')).toHaveCount(1);
  await expect(check(page, 'Billing 2')).toBeVisible();
});

test('NoSearch hides the search field and focuses the first option', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--no-search');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(page.getByRole('checkbox', {name: /Now Learning/})).toBeFocused();
});

test('The Open story renders the popover open with the single label on the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--open');
  await expect(panel(page)).toBeVisible();
  await expect(host(page).locator(SHEET)).toHaveCount(0);
});

test('An empty option list shows the empty message', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--empty');
  await expect(trigger(page)).toHaveText('All');
  await trigger(page).click();
  await expect(page.getByText('No matches', {exact: true})).toBeVisible();
});

test('The trigger has a visible focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await tabTo(page, trigger(page));
  expect(await trigger(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The trigger keeps its width when the selection changes', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  const before = await trigger(page).boundingBox();
  await trigger(page).click();
  await check(page, 'Now Learning 2').check();
  await page.getByRole('button', {name: 'Done', exact: true}).click();
  await expect(trigger(page)).toHaveText('Now Learning');
  const after = await trigger(page).boundingBox();
  expect(after.width).toBeCloseTo(before.width, 0);
});

test('A host 240px wide at 1280px opens the popover, not the sheet', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default');
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  await trigger(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(host(page).locator(SHEET)).toHaveCount(0);
});

test('At 390px the picker opens as a sheet whose Done names the draft count', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default', {width: 390});
  await trigger(page).click();
  await expect(page.getByRole('dialog', {name: 'Source system'})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Done · 0 selected', exact: true})).toBeVisible();
  await check(page, 'Billing 2').check();
  await expect(page.getByRole('button', {name: 'Done · 1 selected', exact: true})).toBeVisible();
  const box = await trigger(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Done in the sheet applies the draft, closes the sheet and returns focus to the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default', {width: 390});
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await trigger(page).click();
  await check(page, 'Billing 2').check();
  await page.getByRole('button', {name: 'Done · 1 selected', exact: true}).click();
  expect(await changes()).toEqual([{value: ['billing']}]);
  await expect(host(page).locator(SHEET)).toHaveJSProperty('open', false);
  await expect(trigger(page)).toHaveText('Billing');
  await expect(trigger(page)).toBeFocused();
});

test('Escape in the sheet discards the draft and returns focus to the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default', {width: 390});
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await trigger(page).click();
  await check(page, 'Billing 2').check();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', {name: 'Source system'})).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
  expect(await changes()).toEqual([]);
  await expect(trigger(page)).toHaveText('All');
});

test('A long option label carries its full text in title', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--long-text');
  await trigger(page).click();
  await expect(page.getByTitle('EU regulated customer data disputes and escalations')).toBeVisible();
});

test('Long text stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--long-text', {width: 320});
  await expect(trigger(page)).toHaveText('2 selected');
  await expectNoOverflow(page, '.ms-trigger');
  const box = await trigger(page).boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});

test('A 240px column at 1280px keeps the trigger at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default', {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await trigger(page).boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await trigger(page).boundingBox()).height).toBeLessThan(44);
});

test('The trigger is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default', {width: 320});
  expect((await trigger(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
});
