import {chromium, expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-multi-select';
const SHEET = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';
const story = (name) => `components-molecules-multi-select--${name}`;
const host = (page) => page.locator(HOST);
// The button of the narrow layout (below 40rem).
const trigger = (page) => host(page).locator('.ms-trigger');
const check = (page, name) => page.getByRole('checkbox', {name, exact: true});
// The field of the wide layout.
const input = (page) => host(page).getByRole('combobox', {name: 'Source system'});
const field = (page) => host(page).locator('.ms-field');
const listbox = (page) => host(page).getByRole('listbox', {name: 'Source system'});
const option = (page, name) => listbox(page).getByRole('option', {name, exact: true});
const remove = (page, name) => host(page).getByRole('button', {name: `Remove ${name}`, exact: true});
const badges = (page) => host(page).locator('.ms-badges .ms-badge-label');
const more = (page) => host(page).getByRole('button', {name: /show all selected$/});
const less = (page) => host(page).getByRole('button', {name: 'Show less', exact: true});
const clear = (page) => host(page).getByRole('button', {name: 'Clear selection', exact: true});
const chevron = (page) => host(page).getByRole('button', {name: 'Show options', exact: true});
const summary = (page) => host(page).locator('.ms-badge.summary');
const live = (page) => host(page).locator('[aria-live="polite"]');
const value = (page) => host(page).evaluate((el) => el.value);
const outline = (locator) => locator.evaluate((el) => getComputedStyle(el).outlineStyle);
const open = (page) => expect(input(page)).toHaveAttribute('aria-expanded', 'true');
const closed = (page) => expect(input(page)).toHaveAttribute('aria-expanded', 'false');
const activeRow = (page) => listbox(page).locator('.ms-row.is-active .ms-row-label');

test('Closed with nothing selected, the placeholder is All or allLabel', async ({page}) => {
  await openStory(page, story('default'));
  await expect(input(page)).toHaveAttribute('placeholder', 'All');
  await closed(page);
  await expect(listbox(page)).toBeHidden();
  await expect(host(page).locator('.ms-search-icon')).toBeVisible();
  await expect(host(page).locator('.ms-badge')).toHaveCount(0);
  await setProps(page, {allLabel: 'All sources'});
  await expect(input(page)).toHaveAttribute('placeholder', 'All sources');
});

test('Closed with a selection, two badges show and further picks show as +N', async ({page}) => {
  await openStory(page, story('selected'));
  await expect(badges(page)).toHaveText(['Now Learning', 'Billing']);
  await expect(remove(page, 'Billing')).toBeVisible();
  await expect(more(page)).toHaveCount(0);
  await expect(host(page).locator('.ms-search-icon')).toHaveCount(0);
  await expect(input(page)).not.toHaveAttribute('placeholder');
  await openStory(page, story('more-selected'));
  await expect(badges(page)).toHaveText(['Now Learning', 'Billing']);
  await expect(more(page)).toHaveText('+2');
  await expect(more(page)).toHaveAccessibleName('+2, show all selected');
});

test('A click on the field opens the list with a count before the search input', async ({page}) => {
  await openStory(page, story('selected'));
  const box = await field(page).boundingBox();
  await page.mouse.click(box.x + box.width - 60, box.y + box.height / 2);
  await open(page);
  await expect(input(page)).toBeFocused();
  await expect(summary(page)).toHaveText('2 selected');
  await expect(clear(page)).toBeVisible();
  await expect(badges(page)).toHaveCount(0);
  await expect(option(page, 'Now Learning 2')).toHaveAttribute('aria-selected', 'true');
  await expect(option(page, 'ITSM 1')).toHaveAttribute('aria-selected', 'false');
  await expect(listbox(page)).toHaveAttribute('aria-multiselectable', 'true');
});

test('A click on a badge label opens the list', async ({page}) => {
  await openStory(page, story('selected'));
  await badges(page).first().click();
  await open(page);
  await expect(input(page)).toBeFocused();
});

test('Tab into the input, typing and ArrowDown each open the list', async ({page}) => {
  await openStory(page, story('default'));
  await tabTo(page, input(page));
  await open(page);
  await page.keyboard.press('Escape');
  await closed(page);
  await page.keyboard.press('ArrowDown');
  await open(page);
  await expect(activeRow(page)).toHaveText('Now Learning');
  await page.keyboard.press('Escape');
  await page.keyboard.type('bil');
  await open(page);
  await expect(listbox(page).getByRole('option')).toHaveCount(1);
});

test('Focus moved from code leaves the list closed', async ({page}) => {
  await openStory(page, story('selected'));
  await input(page).focus();
  await closed(page);
  await expect(badges(page)).toHaveCount(2);
});

test('Type serv, pick by keyboard, type more: focus stays and the text is kept', async ({page}) => {
  await openStory(page, story('selected'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await input(page).click();
  await input(page).evaluate((el) => {
    window.__blurs = 0;
    el.addEventListener('blur', () => (window.__blurs += 1));
  });
  await page.keyboard.type('serv');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([{value: ['now-learning', 'billing', 'customer-service']}]);
  await expect(input(page)).toHaveValue('serv');
  await expect(summary(page)).toHaveText('3 selected');
  await expect(option(page, 'Customer Service 1')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.type('ice');
  await expect(input(page)).toHaveValue('service');
  await expect(input(page)).toBeFocused();
  expect(await page.evaluate(() => window.__blurs)).toBe(0);
  await open(page);
});

test('A mouse pick toggles the row once, keeps focus in the input and keeps the rows in place', async ({page}) => {
  await openStory(page, story('default'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await input(page).click();
  const rows = listbox(page).locator('.ms-row-label');
  const before = await rows.allTextContents();
  await option(page, 'Billing 2').click();
  await expect(input(page)).toBeFocused();
  await open(page);
  expect(await changes()).toEqual([{value: ['billing']}]);
  expect(await rows.allTextContents()).toEqual(before);
  await option(page, 'Now Learning 2').click();
  await option(page, 'Billing 2').click();
  expect(await changes()).toEqual([{value: ['billing']}, {value: ['billing', 'now-learning']}, {value: ['now-learning']}]);
  await expect(option(page, 'Billing 2')).toHaveAttribute('aria-selected', 'false');
});

test('Removing the first badge by keyboard focuses the badge now in its place', async ({page}) => {
  await openStory(page, story('more-selected'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await tabTo(page, remove(page, 'Now Learning'));
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([{value: ['billing', 'customer-service', 'itsm']}]);
  await expect(remove(page, 'Billing')).toBeFocused();
  await closed(page);
});

test('Removing the last badge by keyboard focuses the one before it', async ({page}) => {
  await openStory(page, story('selected'));
  await tabTo(page, remove(page, 'Billing'));
  await page.keyboard.press('Space');
  await expect(remove(page, 'Now Learning')).toBeFocused();
  await closed(page);
});

test('Removing the only badge by keyboard focuses the input with the list closed', async ({page}) => {
  await openStory(page, story('default'));
  await setProps(page, {value: ['billing']});
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await tabTo(page, remove(page, 'Billing'));
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([{value: []}]);
  await expect(input(page)).toBeFocused();
  await closed(page);
});

test('Removing a badge by mouse emits one change and keeps the list closed', async ({page}) => {
  await openStory(page, story('selected'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await remove(page, 'Now Learning').click();
  expect(await changes()).toEqual([{value: ['billing']}]);
  await closed(page);
  await expect(listbox(page)).toBeHidden();
  await expect(input(page)).not.toBeFocused();
});

test('+N expands every badge; Show less and Escape fold them, moving focus', async ({page}) => {
  await openStory(page, story('more-selected'));
  await more(page).click();
  await expect(badges(page)).toHaveText(['Now Learning', 'Billing', 'Customer Service', 'ITSM']);
  await expect(remove(page, 'Customer Service')).toBeFocused();
  await closed(page);
  await less(page).click();
  await expect(badges(page)).toHaveCount(2);
  await expect(more(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(remove(page, 'Customer Service')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(badges(page)).toHaveCount(2);
  await expect(more(page)).toBeFocused();
});

test('Expanded badges stay when focus moves elsewhere and fold when the list opens', async ({page}) => {
  await openStory(page, story('expanded'));
  await page.mouse.click(5, 400);
  await expect(badges(page)).toHaveCount(4);
  await chevron(page).click();
  await open(page);
  await page.keyboard.press('Escape');
  await expect(badges(page)).toHaveCount(2);
});

test('Many expanded badges grow the field and scroll inside it', async ({page}) => {
  await openStory(page, story('default'));
  const options = Array.from({length: 40}, (_, i) => ({value: `s${i}`, label: `Source system ${i}`}));
  await setProps(page, {options, value: options.map((o) => o.value)});
  await more(page).click();
  const box = await field(page).boundingBox();
  expect(box.height).toBeGreaterThan(100);
  expect(box.height).toBeLessThanOrEqual(170);
  expect(await host(page).locator('.ms-badges').evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
});

test('Clear selection empties the value, keeps the list open and focuses the input', async ({page}) => {
  await openStory(page, story('selected'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await input(page).click();
  await clear(page).click();
  expect(await changes()).toEqual([{value: []}]);
  await open(page);
  await expect(input(page)).toBeFocused();
  await expect(summary(page)).toHaveCount(0);
  await expect(listbox(page).locator('[aria-selected="true"]')).toHaveCount(0);
  await expect(live(page)).toHaveText('Selection cleared, 0 selected');
});

test('Clear selection works from the keyboard', async ({page}) => {
  await openStory(page, story('selected'));
  await input(page).click();
  await page.keyboard.press('Shift+Tab');
  await expect(clear(page)).toBeFocused();
  await open(page);
  await page.keyboard.press('Enter');
  await expect(input(page)).toBeFocused();
  await open(page);
  expect(await value(page)).toEqual([]);
});

test('Arrows wrap, Enter needs an active row and a new search clears it', async ({page}) => {
  await openStory(page, story('default'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await tabTo(page, input(page));
  await expect(input(page)).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await expect(activeRow(page)).toHaveText('ITSM');
  await page.keyboard.press('ArrowDown');
  await expect(activeRow(page)).toHaveText('Now Learning');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('ArrowUp');
  await expect(activeRow(page)).toHaveText('ITSM');
  await page.keyboard.type('i');
  await expect(activeRow(page)).toHaveCount(0);
  await expect(input(page)).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([]);
});

test('Escape, the chevron and leaving the field close the list and clear the search', async ({page}) => {
  await openStory(page, story('selected'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');

  await input(page).click();
  await page.keyboard.type('bil');
  await page.keyboard.press('Escape');
  await closed(page);
  await expect(input(page)).toHaveValue('');
  await expect(input(page)).toBeFocused();

  await page.keyboard.type('bil');
  await chevron(page).click();
  await closed(page);
  await expect(input(page)).toHaveValue('');
  await chevron(page).click();
  await open(page);
  await expect(input(page)).toBeFocused();

  await page.keyboard.type('bil');
  await page.keyboard.press('Tab');
  await closed(page);
  await expect(input(page)).toHaveValue('');

  await input(page).click();
  await page.mouse.click(5, 400);
  await closed(page);
  await expect(badges(page)).toHaveText(['Now Learning', 'Billing']);
  expect(await changes()).toEqual([]);
});

test('A new value or options while open update the list and leave search and focus alone', async ({page}) => {
  await openStory(page, story('default'));
  await input(page).click();
  await page.keyboard.type('bil');
  await setProps(page, {value: ['billing', 'itsm']});
  await expect(summary(page)).toHaveText('2 selected');
  await expect(option(page, 'Billing 2')).toHaveAttribute('aria-selected', 'true');
  await setProps(page, {options: [{value: 'billing', label: 'Billing', count: 9}, {value: 'bills', label: 'Bills', count: 1}]});
  await expect(listbox(page).getByRole('option')).toHaveCount(2);
  await expect(option(page, 'Billing 9')).toBeVisible();
  await expect(input(page)).toHaveValue('bil');
  await expect(input(page)).toBeFocused();
  await open(page);
});

test('No matches shows when the search or the options leave nothing', async ({page}) => {
  await openStory(page, story('searching'));
  await expect(listbox(page).getByRole('option')).toHaveCount(1);
  await page.keyboard.type('zzz');
  await expect(host(page).getByRole('status')).toHaveText('No matches');
  await closed(page);
  await openStory(page, story('empty'));
  await input(page).click();
  await expect(host(page).getByRole('status')).toHaveText('No matches');
});

test('The description lists the selected options', async ({page}) => {
  await openStory(page, story('selected'));
  await expect(input(page)).toHaveAccessibleDescription('Selected: Now Learning and Billing');
  await openStory(page, story('default'));
  await expect(input(page)).toHaveAccessibleDescription('');
});

test('The live region names the option that was added and the one that was removed', async ({page}) => {
  await openStory(page, story('default'));
  await expect(live(page)).toHaveText('');
  await input(page).click();
  await option(page, 'Billing 2').click();
  await expect(live(page)).toHaveText('Billing added, 1 selected');
  await option(page, 'ITSM 1').click();
  await expect(live(page)).toHaveText('ITSM added, 2 selected');
  await option(page, 'Billing 2').click();
  await expect(live(page)).toHaveText('Billing removed, 1 selected');
  await page.keyboard.press('Escape');
  await remove(page, 'ITSM').click();
  await expect(live(page)).toHaveText('ITSM removed, 0 selected');
});

test('Remove and clear buttons are at least 24px both ways, also in the small size', async ({page}) => {
  for (const size of ['md', 'sm']) {
    await openStory(page, story('selected'));
    await setProps(page, {size});
    let box = await remove(page, 'Billing').boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    expect((await field(page).boundingBox()).height).toBe(size === 'sm' ? 32 : 40);
    await input(page).click();
    box = await clear(page).boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    expect((await field(page).boundingBox()).height).toBe(size === 'sm' ? 32 : 40);
  }
});

test('The field keeps its width whatever is selected, open or closed, and long labels stay inside', async ({page}) => {
  await openStory(page, story('default'));
  const width = async () => (await field(page).boundingBox()).width;
  const before = await width();
  await setProps(page, {value: ['now-learning', 'billing', 'itsm']});
  expect(await width()).toBeCloseTo(before, 0);
  await input(page).click();
  expect(await width()).toBeCloseTo(before, 0);
  for (const size of [700, 640]) {
    await openStory(page, story('long-text'), {width: size});
    await expectNoOverflow(page, '.ms-field');
  }
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  await expectNoOverflow(page, '.ms-field');
  const badge = await host(page).locator('.ms-badge').first().boundingBox();
  expect(badge.width).toBeLessThanOrEqual(136);
});

test('A long option label carries its full text in title', async ({page}) => {
  await openStory(page, story('long-text'));
  await expect(badges(page).first()).toHaveAttribute('title', 'EU regulated customer data disputes and escalations');
  await input(page).click();
  await expect(listbox(page).getByTitle('EU regulated customer data disputes and escalations')).toBeVisible();
});

test('Every control has a visible focus ring', async ({page}) => {
  await openStory(page, story('more-selected'));
  await tabTo(page, remove(page, 'Now Learning'));
  expect(await outline(remove(page, 'Now Learning'))).not.toBe('none');
  await tabTo(page, more(page));
  expect(await outline(more(page))).not.toBe('none');
  await page.keyboard.press('Enter');
  await tabTo(page, less(page));
  expect(await outline(less(page))).not.toBe('none');
  await page.keyboard.press('Tab');
  await expect(input(page)).toBeFocused();
  expect(await outline(field(page))).toBe('solid');
  await page.keyboard.press('Shift+Tab');
  await expect(clear(page)).toBeFocused();
  expect(await outline(clear(page))).not.toBe('none');
});

test('In forced colours, active and picked rows differ from the others and from each other', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, story('default'));
  await setProps(page, {value: ['billing', 'itsm']});
  await input(page).click();
  await page.keyboard.press('ArrowDown');
  const look = (name) =>
    option(page, name).evaluate((el) => {
      const style = getComputedStyle(el);
      return `${style.backgroundColor} ${style.color} ${style.outlineStyle}`;
    });
  const plain = await look('Marketing 1');
  const active = await look('Now Learning 2');
  const picked = await look('Billing 2');
  expect(new Set([plain, active, picked]).size).toBe(3);
  await page.keyboard.press('ArrowUp');
  const activePicked = await look('ITSM 1');
  expect(new Set([plain, active, picked, activePicked]).size).toBe(4);
});

test('Crossing to the narrow layout while open shows the closed button and emits nothing', async ({page}) => {
  await openStory(page, story('selected'), {width: 1024});
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await input(page).click();
  await page.keyboard.type('bil');
  await page.setViewportSize({width: 390, height: 800});
  await expect(trigger(page)).toHaveText('2 selected');
  await expect(host(page).locator(SHEET)).toHaveJSProperty('open', false);
  await expect(input(page)).toHaveCount(0);

  await trigger(page).click();
  await check(page, 'ITSM 1').check();
  await page.setViewportSize({width: 1024, height: 800});
  await closed(page);
  await expect(input(page)).toHaveValue('');
  await expect(badges(page)).toHaveText(['Now Learning', 'Billing']);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await value(page)).toEqual(['now-learning', 'billing']);
  expect(await changes()).toEqual([]);
});

test('A 240px column at 1280px keeps the field, not the sheet, at desktop height', async ({page}) => {
  await openStory(page, story('default'), {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await field(page).boundingBox()).height).toBe(40);
  await expect(trigger(page)).toHaveCount(0);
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


test('Clear all empties the sheet draft and Done emits an empty selection', async ({page}) => {
  await openStory(page, story('selected'), {width: 390});
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await trigger(page).click();
  await expect(check(page, 'Billing 2')).toBeChecked();
  await page.getByRole('button', {name: 'Clear all', exact: true}).click();
  await expect(check(page, 'Billing 2')).not.toBeChecked();
  await expect(page.getByRole('button', {name: 'Clear all', exact: true})).toBeDisabled();
  await page.getByRole('button', {name: 'Done · 0 selected', exact: true}).click();
  expect(await changes()).toEqual([{value: []}]);
  await expect(trigger(page)).toHaveText('All');
});

test('The sheet search filters the options and starts empty after a discard', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await trigger(page).click();
  const search = page.getByRole('searchbox', {name: 'Search Source system'});
  await search.fill('bil');
  await expect(page.getByRole('checkbox')).toHaveCount(1);
  await check(page, 'Billing 2').check();
  await page.keyboard.press('Escape');
  await trigger(page).click();
  await expect(search).toHaveValue('');
  await expect(check(page, 'Billing 2')).not.toBeChecked();
});

test('Long text stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--long-text', {width: 320});
  await expect(trigger(page)).toHaveText('2 selected');
  await expectNoOverflow(page, '.ms-trigger');
  const box = await trigger(page).boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});

test('The trigger is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-multi-select--default', {width: 320});
  expect((await trigger(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('Escape that cancels a composition leaves the list and the search text alone', async ({page}) => {
  await openStory(page, story('selected'));
  await input(page).click();
  await page.keyboard.type('bil');
  await input(page).dispatchEvent('keydown', {key: 'Escape', isComposing: true, bubbles: true, composed: true});
  await open(page);
  await expect(input(page)).toHaveValue('bil');
});

test('A change that reads like the previous one is still announced', async ({page}) => {
  await openStory(page, story('default'));
  // Counts what a screen reader is told: content added to the live region, or changed in it.
  await live(page).evaluate((region) => {
    window.__announced = [];
    new MutationObserver(() => window.__announced.push(region.textContent.trim())).observe(region, {
      childList: true,
      characterData: true,
      subtree: true
    });
  });
  const announced = () => page.evaluate(() => window.__announced.filter(Boolean));
  await input(page).click();
  await option(page, 'Billing 2').click();
  await expect.poll(announced).toEqual(['Billing added, 1 selected']);
  // The host takes the pick back (as Back does on the Leaderboard), and the user picks it again.
  await setProps(page, {value: []});
  await option(page, 'Billing 2').click();
  await expect.poll(announced).toEqual(['Billing added, 1 selected', 'Billing added, 1 selected']);
});

test('A click in a gap between expanded badges opens the list', async ({page}) => {
  await openStory(page, story('expanded'));
  const first = await host(page).locator('.ms-badge').nth(0).boundingBox();
  await page.mouse.click(first.x + first.width + 4, first.y + first.height / 2);
  await open(page);
  await expect(input(page)).toBeFocused();
});

test('A press on the scroll bar of the expanded badges does not fold them', async ({baseURL}) => {
  // Headless Chromium hides scroll bars unless it is launched without that flag.
  const browser = await chromium.launch({ignoreDefaultArgs: ['--hide-scrollbars']});
  try {
    const page = await browser.newPage({baseURL});
    await openStory(page, story('default'));
    const options = Array.from({length: 40}, (_, i) => ({value: `s${i}`, label: `Source system ${i}`}));
    await setProps(page, {options, value: options.map((o) => o.value)});
    await more(page).click();
    const scroller = host(page).locator('.ms-badges');
    const bar = await scroller.evaluate((el) => el.offsetWidth - el.clientWidth);
    expect(bar).toBeGreaterThan(0);
    const box = await scroller.boundingBox();
    await page.mouse.click(box.x + box.width - bar / 2, box.y + box.height / 2);
    await closed(page);
    await expect(badges(page)).toHaveCount(40);
  } finally {
    await browser.close();
  }
});

// Headless Chromium's scroll bar takes no width, as an overlay scroll bar (the macOS default) does not.
for (const dir of ['ltr', 'rtl']) {
  test(`A press on an overlay scroll bar of the expanded badges does not fold them, and a gap still opens (${dir})`, async ({page}) => {
    await openStory(page, story('default'));
    await host(page).evaluate((el, value) => (el.dir = value), dir);
    const options = Array.from({length: 40}, (_, i) => ({value: `s${i}`, label: `Source system ${i}`}));
    await setProps(page, {options, value: options.map((o) => o.value)});
    await more(page).click();
    const scroller = host(page).locator('.ms-badges');
    expect(await scroller.evaluate((el) => [el.offsetWidth - el.clientWidth, el.scrollHeight > el.clientHeight])).toEqual([0, true]);
    const box = await scroller.boundingBox();
    await page.mouse.click(dir === 'rtl' ? box.x + 3 : box.x + box.width - 3, box.y + box.height / 2);
    await closed(page);
    await expect(badges(page)).toHaveCount(40);
    // The gap after the first badge, well away from the scroll bar.
    const first = await host(page).locator('.ms-badge').nth(0).boundingBox();
    await page.mouse.click(dir === 'rtl' ? first.x - 4 : first.x + first.width + 4, first.y + first.height / 2);
    await open(page);
  });
}

// Presses a key once and holds it, so the later keydowns are repeats.
async function hold(page, key, keydowns = 5) {
  for (let i = 0; i < keydowns; i += 1) await page.keyboard.down(key);
  await page.keyboard.up(key);
}

test('A held Enter toggles the active row once, and a held arrow keeps moving', async ({page}) => {
  await openStory(page, story('default'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await tabTo(page, input(page));
  await hold(page, 'ArrowDown', 3);
  await expect(activeRow(page)).toHaveText('Billing');
  await hold(page, 'Enter');
  expect(await changes()).toEqual([{value: ['billing']}]);
});

test('A held Enter on Clear selection clears once and toggles nothing', async ({page}) => {
  await openStory(page, story('selected'));
  const changes = await captureEvents(page, 'dbp-multi-select:change');
  await input(page).click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+Tab');
  await expect(clear(page)).toBeFocused();
  await hold(page, 'Enter');
  expect(await changes()).toEqual([{value: []}]);
  await expect(input(page)).toBeFocused();
});
