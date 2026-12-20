import {expect, test} from '@playwright/test';
import {expectNoOverflow} from './support/components.mjs';
import {openStory} from './support/story.mjs';
import {navigations, templateData} from './support/pages.mjs';

const PAGE = 'x-2350307-dashboar-dashboard-boilerplate-overview-page';
const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-overview-template';
const PREFIX = 'x-2350307-dashboar-dashboard-boilerplate-';
const BASE_PATH = '/aiux/dashboard-boilerplate';
const story = (name) => `pages-overview--${name}`;

const overview = (page) => page.locator(PAGE);
const data = (page) => templateData(page, TEMPLATE);
const kpiTiles = (page) => overview(page).getByRole('region', {name: 'Key indicators'}).locator(`${PREFIX}kpi-tile`);
const usersSelect = (page) => overview(page).getByRole('combobox', {name: 'Users'});
const compareSwitch = (page) => overview(page).getByRole('switch', {name: 'Compare to previous period'});

// Dispatches the filter bar's range detail on the template, as the packaged date picker would.
// The picker's own calendar UI is covered by its component spec.
function emitRange(page, range) {
  return page.evaluate(
    ({tag, detail}) => {
      const template = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
      template.dispatchEvent(new CustomEvent('dbp-overview:filter-change', {bubbles: true, composed: true, detail: {range: detail}}));
    },
    {tag: TEMPLATE, detail: range}
  );
}

test('Default sets the document title and shows the four KPIs, the trend and the health score', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Overview');
  await expect(overview(page).getByRole('heading', {level: 1, name: 'Overview'})).toBeVisible();
  await expect(kpiTiles(page)).toHaveCount(4);
  await expect(overview(page).getByRole('heading', {name: 'Agent runs per day'})).toBeVisible();
  await expect(overview(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  expect(await navigations(page)).toEqual([]);
});

test('Default shows the freshness caption and the period sentence', async ({page}) => {
  await openStory(page, story('default'));
  await expect(overview(page).getByText(/Data through/)).toBeVisible();
  await expect(overview(page).getByText(/Selected: .* \(UTC\), compared with/)).toBeVisible();
});

test('DeepLinked restores the 7-day range and the internal cohort on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const view = await data(page);
  expect(view.filters.range.dynamicTimeRange).toBe('last-7');
  expect(view.filters.range.start).toBe('2026-12-12');
  await expect(usersSelect(page)).toHaveValue('internal');
  await expect(kpiTiles(page)).toHaveCount(4);
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalid = await data(page);
  await expect(usersSelect(page)).toHaveValue('all');
  expect(await navigations(page)).toEqual([]);

  await openStory(page, story('default'));
  expect(invalid).toEqual(await data(page));
});

test('Empty shows the empty states and no sample rows', async ({page}) => {
  const {errors} = await openStory(page, story('empty'));
  expect(errors).toEqual([]);
  await expect(overview(page).getByText('Nothing needs attention')).toBeVisible();
  await expect(overview(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  await expect(overview(page).locator(`${PREFIX}trend-chart`)).toHaveCount(0);
  await expect(kpiTiles(page)).toHaveCount(4);
  const view = await data(page);
  expect(view.kpis.items[0].value).toBeNull();
  expect(view.kpis.items[0].link).toBeNull();
  expect(view.recent.items).toEqual([]);
});

test('clearing the users filter from the empty state restores results', async ({page}) => {
  await openStory(page, story('empty'));
  await usersSelect(page).selectOption('all');
  expect(await navigations(page)).toEqual([
    {path: '/overview', query: {}, shallow: true, replace: false}
  ]);
  await expect.poll(async () => (await data(page)).kpis.items[0].value).toBeGreaterThan(0);
  await expect(overview(page).getByText('Nothing needs attention')).toHaveCount(0);
});

test('Changing the users select records a history entry with the users key', async ({page}) => {
  await openStory(page, story('default'));
  await usersSelect(page).selectOption('internal');
  expect(await navigations(page)).toEqual([
    {path: '/overview', query: {users: 'internal'}, shallow: true, replace: false}
  ]);
  await expect(usersSelect(page)).toHaveValue('internal');
  await expect.poll(async () => (await data(page)).filters.appliedCount).toBe(1);
});

test('A new range from the filter bar writes the range key and reloads the data', async ({page}) => {
  await openStory(page, story('default'));
  await emitRange(page, {start: '2026-12-12', end: '2026-12-18', dynamicTimeRange: 'last-7'});
  expect(await navigations(page)).toEqual([
    {path: '/overview', query: {range: 'last-7'}, shallow: true, replace: false}
  ]);
  await expect.poll(async () => (await data(page)).filters.range.dynamicTimeRange).toBe('last-7');
});

test('The compare switch reloads without a navigation and drops the previous period', async ({page}) => {
  await openStory(page, story('default'));
  expect((await data(page)).trend.legend).toHaveLength(3);
  await compareSwitch(page).click();
  await expect(compareSwitch(page)).not.toBeChecked();
  await expect.poll(async () => (await data(page)).trend.legend.length).toBe(2);
  const view = await data(page);
  expect(view.kpis.items[0].delta).toBeNull();
  expect(view.filters.compare).toBe(false);
  expect(await navigations(page)).toEqual([]);
});

test('Refresh reloads without a navigation and keeps focus on the button', async ({page}) => {
  await openStory(page, story('default'));
  const before = await data(page);
  const refresh = overview(page).getByRole('button', {name: 'Refresh data'});
  await refresh.click();
  await expect(refresh).toBeFocused();
  expect(await data(page)).toEqual(before);
  expect(await navigations(page)).toEqual([]);
});

test('KPI and summary links are app paths under the base path', async ({page}) => {
  await openStory(page, story('default'));
  const view = await data(page);
  const hrefs = view.kpis.items.map((kpi) => kpi.link.href);
  expect(hrefs).toEqual([
    `${BASE_PATH}/records`,
    `${BASE_PATH}/records`,
    `${BASE_PATH}/logs?level=Error`,
    `${BASE_PATH}/records`
  ]);
  expect(view.summaries.topAgents.link.href).toBe(`${BASE_PATH}/analytics?tab=agents`);
  for (const item of view.attention.items) expect(item.action.href.startsWith(BASE_PATH)).toBe(true);
});

test('Mobile at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expect(overview(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  await expectNoOverflow(page);
});

test('from InvalidUrl, a users change drops the junk range from the recorded query', async ({page}) => {
  await openStory(page, story('invalid-url'));
  await usersSelect(page).selectOption('internal');
  expect(await navigations(page)).toEqual([
    {path: '/overview', query: {users: 'internal'}, shallow: true, replace: false}
  ]);
  await expect(usersSelect(page)).toHaveValue('internal');
});

test('compare off, then a users change keeps compare off and records only users', async ({page}) => {
  await openStory(page, story('default'));
  await compareSwitch(page).click();
  await expect(compareSwitch(page)).not.toBeChecked();
  await usersSelect(page).selectOption('external');
  expect(await navigations(page)).toEqual([
    {path: '/overview', query: {users: 'external'}, shallow: true, replace: false}
  ]);
  await expect.poll(async () => (await data(page)).filters.compare).toBe(false);
  await expect(compareSwitch(page)).not.toBeChecked();
  await expect.poll(async () => (await data(page)).trend.legend.length).toBe(2);
});

test('a custom-span deep link shows that period with no preset token', async ({page}) => {
  await openStory(page, story('custom-range'));
  const view = await data(page);
  expect(view.filters.range.start).toBe('2026-12-01');
  expect(view.filters.range.end).toBe('2026-12-10');
  expect(view.filters.range.dynamicTimeRange).toBe('');
  expect(view.filters.appliedCount).toBe(1);
  await expect(overview(page).getByText(/Selected: .* \(UTC\)/)).toBeVisible();
});

test('a one-day range uses the singular wording in the comparison and the attention list', async ({page}) => {
  await openStory(page, story('one-day'));
  const view = await data(page);
  expect(view.kpis.items[0].delta.comparison).toBe('Compared with the previous day');
  await expect(overview(page).getByText('2 widgets were never shown in 1 day')).toBeVisible();
});

test('below 40rem the filter panel users select records the cohort value', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await overview(page).getByRole('button', {name: /^Filters/}).click();
  await usersSelect(page).selectOption('external');
  expect(await navigations(page)).toEqual([
    {path: '/overview', query: {users: 'external'}, shallow: true, replace: false}
  ]);
});

// The newest conversation of the dataset (its id is the Record detail board's conversation).
const NEWEST_CONVERSATION_ID = '98354e68fbdd5750959ffda8beefdc1d';

test('recent conversation links open real records, newest first', async ({page}) => {
  await openStory(page, story('default'));
  const view = await data(page);
  expect(view.recent.items).toHaveLength(5);
  expect(view.recent.items[0].href).toBe(`${BASE_PATH}/records/${NEWEST_CONVERSATION_ID}`);
  for (const item of view.recent.items) {
    expect(item.href).toMatch(new RegExp(`^${BASE_PATH}/records/[0-9a-f]{32}$`));
  }
});
