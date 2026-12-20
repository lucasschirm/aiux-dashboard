import {expect, test} from '@playwright/test';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';
import {openStory} from './support/story.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-overview-template';
const PREFIX = 'x-2350307-dashboar-dashboard-boilerplate-';
const STORY = (name) => `components-templates-overview-template--${name}`;

const template = (page) => page.locator(HOST);
// Number of columns in the grid `levels` ancestors above the first element matching `selector`.
const gridColumns = (page, selector, levels = 0) =>
  template(page).locator(selector).first().evaluate((el, up) => {
    let node = el;
    for (let i = 0; i < up; i += 1) node = node.parentElement;
    return getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length;
  }, levels);
const kpiColumns = (page) => gridColumns(page, 'section[aria-label="Key indicators"]');
// The trend card sits directly in its grid; the summaries and activity lists sit inside a section-card.
const trendColumns = (page) => gridColumns(page, `${PREFIX}chart-card`, 1);
const summaryColumns = (page) => gridColumns(page, `${PREFIX}bar-list`, 2);
const splitColumns = (page) => gridColumns(page, `${PREFIX}activity-list`, 2);

test('Default shows the header, four KPI tiles, the trend chart and the health score', async ({page}) => {
  await openStory(page, STORY('default'));
  await expect(template(page).getByRole('heading', {level: 1, name: 'Overview'})).toBeVisible();
  await expect(template(page).getByRole('region', {name: 'Key indicators'}).locator(`${PREFIX}kpi-tile`)).toHaveCount(4);
  await expect(template(page).getByRole('heading', {name: 'Agent runs per day'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
});

test('Filter change re-emits dbp-overview:filter-change with the filter bar detail', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-overview:filter-change');
  await template(page).getByRole('combobox', {name: 'Users'}).selectOption('internal');
  expect(await events()).toEqual([{id: 'cohort', value: 'internal'}]);
});

test('Compare toggle re-emits the compare state', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-overview:filter-change');
  await template(page).getByRole('switch', {name: 'Compare to previous period'}).click();
  expect(await events()).toEqual([{compare: false}]);
});

test('Refresh re-emits dbp-overview:refresh once and keeps focus on the button', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-overview:refresh');
  const refresh = template(page).getByRole('button', {name: 'Refresh data'});
  await tabTo(page, refresh);
  await page.keyboard.press('Enter');
  await expect(refresh).toBeFocused();
  expect(await events()).toHaveLength(1);
});

test('Loading shows no chart or health content while the headings stay', async ({page}) => {
  await openStory(page, STORY('loading'));
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  await expect(template(page).locator(`${PREFIX}trend-chart`)).toHaveCount(0);
  await expect(template(page).locator(`${PREFIX}health-score-card`)).toHaveCount(0);
});

test('Loading puts the KPI tiles in the loading state', async ({page}) => {
  await openStory(page, STORY('loading'));
  await expect(template(page).getByRole('region', {name: 'Key indicators'}).locator(`${PREFIX}kpi-tile`)).toHaveCount(4);
  const states = await template(page)
    .getByRole('region', {name: 'Key indicators'})
    .locator(`${PREFIX}kpi-tile`)
    .evaluateAll((tiles) => tiles.map((tile) => tile.state));
  expect(states).toEqual(['loading', 'loading', 'loading', 'loading']);
});

test('Retry on the trend error re-emits dbp-overview:refresh once', async ({page}) => {
  await openStory(page, STORY('error'));
  const events = await captureEvents(page, 'dbp-overview:refresh');
  await template(page).getByRole('button', {name: 'Retry'}).click();
  expect(await events()).toEqual([{}]);
});

test('Empty shows the empty texts and no sample rows', async ({page}) => {
  await openStory(page, STORY('empty'));
  await expect(template(page).getByText('Nothing needs attention')).toBeVisible();
  await expect(template(page).locator(`${PREFIX}trend-chart`)).toHaveCount(0);
});

test('Empty shows the empty view for model cost and outcomes, with no sub-text or links on the KPIs', async ({page}) => {
  await openStory(page, STORY('empty'));
  await expect(template(page).getByRole('heading', {name: 'Model cost'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Question outcomes'})).toBeVisible();
  await expect(template(page).getByText('No data')).toHaveCount(0);
  await expect(template(page).locator(`${PREFIX}section-card[state="empty"]`).filter({hasText: 'Model cost'})).toHaveCount(1);
  await expect(template(page).locator(`${PREFIX}section-card[state="empty"]`).filter({hasText: 'Question outcomes'})).toHaveCount(1);
  const kpis = template(page).getByRole('region', {name: 'Key indicators'});
  await expect(kpis.getByText('39 active users')).toHaveCount(0);
  await expect(kpis.getByRole('link', {name: /Records/})).toHaveCount(0);
});

test('Empty hides the footer links of the empty sections', async ({page}) => {
  await openStory(page, STORY('empty'));
  await expect(template(page).getByRole('heading', {name: 'Top agents'})).toBeVisible();
  await expect(template(page).getByRole('link', {name: /All 6 agents/})).toHaveCount(0);
  await expect(template(page).getByRole('link', {name: /View all/})).toHaveCount(0);
});

test('Error shows the trend error while KPIs, health and the lists still render', async ({page}) => {
  await openStory(page, STORY('error'));
  await expect(template(page).getByText('Could not load this data')).toBeVisible();
  await expect(template(page).getByRole('region', {name: 'Key indicators'}).locator(`${PREFIX}kpi-tile`)).toHaveCount(4);
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Top agents'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Needs attention'})).toBeVisible();
});

test('Stale health shows a warning notice above the health score', async ({page}) => {
  await openStory(page, STORY('stale'));
  const notice = template(page).locator('.state-notice');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('Data is delayed');
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
});

test('Stale at 1366 keeps the health card level with the trend card', async ({page}) => {
  await openStory(page, STORY('stale'), {width: 1366});
  const trend = template(page).locator(`${PREFIX}chart-card`);
  const health = template(page).locator(`${PREFIX}health-score-card`);
  await expect(template(page).locator('.state-notice')).toBeVisible();
  const trendBox = await trend.boundingBox();
  const healthBox = await health.boundingBox();
  expect(Math.abs(healthBox.y + healthBox.height - (trendBox.y + trendBox.height))).toBeLessThanOrEqual(2);
});

test('Stale shows the trend state message from the data', async ({page}) => {
  await openStory(page, STORY('stale'));
  await expect(template(page).getByText('Showing the last successful snapshot.')).toBeVisible();
});

test('Stale keeps the trend chart visible under the stale header', async ({page}) => {
  await openStory(page, STORY('stale'));
  await expect(template(page).getByRole('link', {name: /Analytics snapshot 3 hours old/})).toBeVisible();
  await expect(template(page).locator(`${PREFIX}trend-chart`)).toBeVisible();
});

test('LongText wraps at 320 without horizontal overflow', async ({page}) => {
  await openStory(page, STORY('long-text'), {width: 320});
  await expectNoOverflow(page);
});

test('Desktop at 1366 lays out four KPIs, trend beside health and three summaries', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  expect(await kpiColumns(page)).toBe(4);
  expect(await trendColumns(page)).toBe(2);
  expect(await summaryColumns(page)).toBe(3);
  expect(await splitColumns(page)).toBe(2);
});

test('Tablet at 696 lays out two KPIs, stacked trend and health, two summaries', async ({page}) => {
  await openStory(page, STORY('default'), {width: 696});
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  expect(await kpiColumns(page)).toBe(2);
  expect(await trendColumns(page)).toBe(1);
  expect(await summaryColumns(page)).toBe(2);
  expect(await splitColumns(page)).toBe(1);
});

test('Mobile at 390 lays out two KPIs and one column everywhere, with no horizontal overflow', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  expect(await kpiColumns(page)).toBe(2);
  expect(await trendColumns(page)).toBe(1);
  expect(await summaryColumns(page)).toBe(1);
  expect(await splitColumns(page)).toBe(1);
  await expectNoOverflow(page);
});

test('Desktop at 1024 lays out the same four KPIs, side-by-side trend and health, and three summaries', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1024});
  await expect(template(page).getByRole('heading', {name: 'Health score'})).toBeVisible();
  expect(await kpiColumns(page)).toBe(4);
  expect(await trendColumns(page)).toBe(2);
  expect(await summaryColumns(page)).toBe(3);
  expect(await splitColumns(page)).toBe(2);
});

test('At 1366 the Filters button and the inline panel are hidden, and the bar shows its own controls', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  await expect(template(page).getByRole('button', {name: /^Filters/})).toBeHidden();
  await expect(template(page).locator('.filter-panel')).toBeHidden();
  await expect(template(page).getByRole('combobox', {name: 'Users'})).toBeVisible();
});

test('At 390 the Filters button opens the inline panel and aria-expanded flips between false and true', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const toggle = template(page).getByRole('button', {name: /^Filters/});
  const users = template(page).getByRole('combobox', {name: 'Users'});
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(users).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(users).toBeVisible();
  await expect(template(page).getByRole('switch', {name: 'Compare to previous period'})).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(users).toBeHidden();
});

test('At 390 the panel select and compare switch emit the same filter-change details as the desktop bar', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const events = await captureEvents(page, 'dbp-overview:filter-change');
  await template(page).getByRole('button', {name: /^Filters/}).click();
  await template(page).getByRole('combobox', {name: 'Users'}).selectOption('internal');
  await template(page).getByRole('switch', {name: 'Compare to previous period'}).click();
  expect(await events()).toEqual([{id: 'cohort', value: 'internal'}, {compare: false}]);
});

// Sets filters.compare on the story's data, as the host would after a change.
async function hostCompare(page, compare) {
  await setProps(page, {
    data: await page.evaluate((value) => {
      const next = JSON.parse(JSON.stringify(document.querySelector('#storybook-root').firstElementChild.data));
      next.filters.compare = value;
      return next;
    }, compare)
  });
}
// The native checked state and aria-checked describe the same value.
const switchAgrees = (locator) => locator.evaluate((el) => el.checked === (el.getAttribute('aria-checked') === 'true'));

test('The panel switch resyncs to the host value after a click, with and without a host update', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const events = await captureEvents(page, 'dbp-overview:filter-change');
  await template(page).getByRole('button', {name: /^Filters/}).click();
  const compare = template(page).getByRole('switch', {name: 'Compare to previous period'});
  await expect(compare).toBeChecked();
  // No host update: the native state flips, then the template resyncs to the host value (true).
  await compare.click();
  expect(await events()).toEqual([{compare: false}]);
  await expect(compare).toBeChecked();
  expect(await switchAgrees(compare)).toBe(true);
  // Host update: the host sets compare to false, and the switch shows it.
  await hostCompare(page, false);
  await expect(compare).not.toBeChecked();
  await expect(compare).toHaveAttribute('aria-checked', 'false');
  expect(await switchAgrees(compare)).toBe(true);
  // Click with a host update to true: the switch shows the new value.
  await compare.click();
  expect(await events()).toEqual([{compare: false}, {compare: true}]);
  await hostCompare(page, true);
  await expect(compare).toBeChecked();
  expect(await switchAgrees(compare)).toBe(true);
});

test('At 390 the panel switch and select are 44px tall and take keyboard focus', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  await template(page).getByRole('button', {name: /^Filters/}).click();
  const compare = template(page).getByRole('switch', {name: 'Compare to previous period'});
  const box = await template(page).locator('.panel-switch').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  const select = await template(page).getByRole('combobox', {name: 'Users'}).boundingBox();
  expect(select.height).toBeGreaterThanOrEqual(44);
  await tabTo(page, compare);
  await expect(compare).toBeFocused();
  expect(await compare.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The host has no container type; the inner root is the size container', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  const types = await template(page).evaluate((el) => ({
    host: getComputedStyle(el).containerType,
    root: getComputedStyle(el.shadowRoot.querySelector('.page-root')).containerType
  }));
  expect(types).toEqual({host: 'normal', root: 'inline-size'});
});

test('Tablet at 696 puts the third summary on its own full-width row under the first two', async ({page}) => {
  await openStory(page, STORY('default'), {width: 696});
  const cards = template(page).locator('.summaries > *');
  await expect(cards).toHaveCount(3);
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  const third = await cards.nth(2).boundingBox();
  const grid = await template(page).locator('.summaries').boundingBox();
  expect(Math.abs(first.y - second.y)).toBeLessThan(1);
  expect(third.y).toBeGreaterThan(first.y + first.height - 1);
  expect(Math.abs(third.width - grid.width)).toBeLessThan(1);
  expect(third.x).toBeCloseTo(grid.x, 0);
});

test('Desktop at 1366 keeps the three summaries in one row', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  const cards = template(page).locator('.summaries > *');
  const tops = await Promise.all([0, 1, 2].map(async (i) => (await cards.nth(i).boundingBox()).y));
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
});
