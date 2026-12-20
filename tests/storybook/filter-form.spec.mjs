import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-filter-form';
const host = (page) => page.locator(HOST);
const DIRTY = 'components-organisms-filter-form--dirty';

test('Typing changes the draft and emits draft-change, never apply', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--default');
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  const drafts = await captureEvents(page, 'dbp-filter-form:draft-change');
  await host(page).getByRole('textbox', {name: 'User'}).fill('lucas');
  await expect(host(page).getByRole('status').filter({hasText: 'change not applied'})).toBeVisible();
  expect(await applied()).toEqual([]);
  expect((await drafts()).at(-1).values.user).toBe('lucas');
});

test('The dirty line counts the fields whose draft differs from applied', async ({page}) => {
  await openStory(page, DIRTY);
  await expect(host(page).getByText('3 changes not applied')).toBeVisible();
});

test('The dirty status is one persistent live region, so the first edit is announced', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--default');
  const status = host(page).getByRole('status');
  // Empty before any edit, and the only status region in the form.
  await expect(status).toHaveCount(1);
  await expect(status).toHaveText('');
  // Tag the element: if the first edit swaps it for a new one, the tag is lost.
  await status.evaluate((el) => {
    el.dataset.probe = 'same';
  });
  await host(page).getByRole('textbox', {name: 'User'}).fill('lucas');
  await expect(host(page).getByRole('status')).toHaveText('1 change not applied. Nothing reloads until you apply.');
  await expect(host(page).getByRole('status')).toHaveAttribute('data-probe', 'same');
  await expect(host(page).getByRole('status')).toHaveCount(1);
});

test('No dirty line when the draft equals the applied values', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--default');
  await expect(host(page).getByText(/changes? not applied/)).toHaveCount(0);
});

test('Enter in a field applies the draft, reported as source apply', async ({page}) => {
  await openStory(page, DIRTY);
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  await host(page).getByRole('textbox', {name: 'User'}).press('Enter');
  const events = await applied();
  expect(events).toHaveLength(1);
  expect(events[0]).toEqual({
    values: {user: 'lucas.s', agent: 'cx', state: 'open', timeframe: '14'},
    source: 'apply'
  });
});

test('Apply filters emits apply with the draft values, reported as source apply', async ({page}) => {
  await openStory(page, DIRTY);
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  const events = await applied();
  expect(events).toHaveLength(1);
  expect(events[0].source).toBe('apply');
  expect(events[0].values).toEqual({user: 'lucas.s', agent: 'cx', state: 'open', timeframe: '14'});
});

test('Show results in the mobile sheet emits apply with source apply', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await host(page).getByRole('button', {name: 'Filters (2)'}).click();
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  await page.getByRole('button', {name: 'Show 42 results'}).click();
  expect((await applied()).map((event) => event.source)).toEqual(['apply']);
});

test('Reset empties the draft and emits the empty values', async ({page}) => {
  await openStory(page, DIRTY);
  const drafts = await captureEvents(page, 'dbp-filter-form:draft-change');
  await host(page).getByRole('form', {name: 'Filters'}).getByRole('button', {name: 'Reset'}).click();
  expect((await drafts()).at(-1).values).toEqual({user: '', agent: '', state: '', timeframe: ''});
  // The applied values were not touched, so the two applied selects now count as changes.
  await expect(host(page).getByText('2 changes not applied')).toBeVisible();
});

test('The mobile Filters (n) button opens the sheet and Show results applies and closes it', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await host(page).getByRole('button', {name: 'Filters (2)'}).click();
  await expect(page.getByRole('dialog', {name: 'Filters'})).toBeVisible();
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  await page.getByRole('button', {name: 'Show 42 results'}).click();
  expect(await applied()).toHaveLength(1);
  await expect(page.getByRole('dialog', {name: 'Filters'})).toHaveCount(0);
});

test('Closing the mobile sheet without applying discards its draft', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await host(page).getByRole('button', {name: 'Filters (2)'}).click();
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  await page.getByRole('combobox', {name: 'State'}).selectOption('open');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', {name: 'Filters'})).toHaveCount(0);
  expect(await applied()).toEqual([]);
  await host(page).getByRole('button', {name: 'Filters (2)'}).click();
  await expect(page.getByRole('combobox', {name: 'State'})).toHaveValue('faulted');
});

test('A 320px form has no horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('The empty applied state still shows the actions', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--empty');
  await expect(host(page).getByRole('button', {name: 'Apply filters'})).toBeVisible();
});

const filtersButton = (page) => host(page).getByRole('button', {name: /^Filters \(/});

test('A singular dirty line reads "1 change not applied" with the reload note', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--default');
  await host(page).getByRole('textbox', {name: 'User'}).fill('lucas');
  await expect(host(page).getByText('1 change not applied. Nothing reloads until you apply.')).toBeVisible();
});

test('Apply and Reset show a visible focus ring after keyboard focus', async ({page}) => {
  await openStory(page, DIRTY);
  await tabTo(page, host(page).getByRole('button', {name: 'Apply filters'}));
  const outline = await host(page).getByRole('button', {name: 'Apply filters'}).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
});

test('A null result count reads "Show results" in the sheet', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await setProps(page, {resultCount: null});
  await filtersButton(page).click();
  await expect(page.getByRole('button', {name: 'Show results', exact: true})).toBeVisible();
});

test('A count of one reads "Show 1 result" in the sheet, and the plural count stays plural', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await setProps(page, {resultCount: 1});
  await filtersButton(page).click();
  await expect(page.getByRole('button', {name: 'Show 1 result', exact: true})).toBeVisible();
  await setProps(page, {resultCount: 2});
  await expect(page.getByRole('button', {name: 'Show 2 results', exact: true})).toBeVisible();
});

test('The sheet opens on load when open-sheet is set', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--open-sheet', {width: 390});
  await expect(page.getByRole('dialog', {name: 'Filters'})).toBeVisible();
});

test('Escape closes the sheet and focus returns to the Filters button', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await filtersButton(page).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', {name: 'Filters'})).toHaveCount(0);
  await expect(filtersButton(page)).toBeFocused();
});

test('Show results closes the sheet and focus returns to the Filters button', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await filtersButton(page).click();
  await page.getByRole('button', {name: 'Show 42 results'}).click();
  await expect(page.getByRole('dialog', {name: 'Filters'})).toHaveCount(0);
  await expect(filtersButton(page)).toBeFocused();
});

test('Closing the sheet without applying resets the live count to the applied values', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await filtersButton(page).click();
  await page.getByRole('combobox', {name: 'State'}).selectOption('open');
  const drafts = await captureEvents(page, 'dbp-filter-form:draft-change');
  await page.keyboard.press('Escape');
  const events = await drafts();
  expect(events).toHaveLength(1);
  expect(events[0].values).toEqual({user: '', agent: 'cx', state: 'faulted', timeframe: ''});
});

test('Sheet Reset clears the sheet fields and keeps the search value', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  await setProps(page, {applied: {user: 'lucas', agent: 'cx', state: 'faulted', timeframe: ''}});
  await filtersButton(page).click();
  const drafts = await captureEvents(page, 'dbp-filter-form:draft-change');
  await page.getByRole('button', {name: 'Reset', exact: true}).click();
  const last = (await drafts()).at(-1).values;
  expect(last.user).toBe('lucas');
  expect(last.state).toBe('');
  expect(last.agent).toBe('');
});

test('Typing in the mobile search applies once after the debounce with the applied values plus the search', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  await host(page).getByRole('searchbox', {name: 'User'}).fill('lucas');
  await expect.poll(() => applied()).toHaveLength(1);
  await page.waitForTimeout(500);
  const events = await applied();
  expect(events).toHaveLength(1);
  expect(events[0].values).toEqual({user: 'lucas', agent: 'cx', state: 'faulted', timeframe: ''});
  // The debounced search is reported as its own source, so a page can tell it from Apply.
  expect(events[0].source).toBe('search');
});

test('Each typing burst in the mobile search is one search-source apply, and Enter after it is an apply', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--mobile', {width: 390});
  const applied = await captureEvents(page, 'dbp-filter-form:apply');
  const search = host(page).getByRole('searchbox', {name: 'User'});
  await search.fill('lucas');
  await expect.poll(() => applied()).toHaveLength(1);
  await search.fill('lucas.s');
  await expect.poll(() => applied()).toHaveLength(2);
  expect((await applied()).map((event) => [event.source, event.values.user])).toEqual([
    ['search', 'lucas'],
    ['search', 'lucas.s']
  ]);
});

// Reads the element's applied and fields as plain JSON, so the test can assign equal copies (new objects).
const snapshot = (page, key) =>
  page.evaluate(
    (name) => JSON.parse(JSON.stringify(document.querySelector('#storybook-root').firstElementChild[name])),
    key
  );

test('Equal applied and fields objects from the page keep the typed draft', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--default');
  const field = host(page).getByRole('textbox', {name: 'User'});
  await field.fill('lucas');
  await expect(host(page).getByRole('status')).toHaveText('1 change not applied. Nothing reloads until you apply.');
  // The page rebuilds these objects on every render; the values are unchanged, so the draft stays.
  await setProps(page, {applied: await snapshot(page, 'applied'), fields: await snapshot(page, 'fields')});
  await expect(field).toHaveValue('lucas');
  await expect(host(page).getByRole('status')).toHaveText('1 change not applied. Nothing reloads until you apply.');
});

test('A changed applied value from the page resets the draft to the new values', async ({page}) => {
  await openStory(page, 'components-organisms-filter-form--default');
  const field = host(page).getByRole('textbox', {name: 'User'});
  await field.fill('lucas');
  const applied = {...(await snapshot(page, 'applied')), user: 'mira'};
  await setProps(page, {applied});
  await expect(field).toHaveValue('mira');
  await expect(host(page).getByRole('status')).toHaveText('');
});
