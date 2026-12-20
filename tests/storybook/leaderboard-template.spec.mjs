import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-leaderboard-template';
const FILTER_BAR = 'x-2350307-dashboar-dashboard-boilerplate-filter-bar';
const MULTI_SELECT = 'x-2350307-dashboar-dashboard-boilerplate-multi-select';
// The drawer's footer Close button; the overlay's header close button has the same accessible name.
const footerClose = (page) => host(page).locator('[slot="footer"]').getByRole('button', {name: 'Close', exact: true});
const ID = (name) => `components-templates-leaderboard-template--${name}`;
const host = (page) => page.locator(HOST);

// Grid tracks of the KPI list: 6 desktop, 3 tablet, 2 mobile.
const kpiColumns = (page) =>
  host(page)
    .getByRole('list', {name: 'Portfolio KPIs'})
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

// Dispatches a component event on a child of the template, the way the component itself would.
const emitFrom = (page, selector, name, detail) =>
  host(page).locator(selector).evaluate((el, [eventName, eventDetail]) => {
    el.dispatchEvent(new CustomEvent(eventName, {bubbles: true, composed: true, detail: eventDetail}));
  }, [name, detail]);

test('Default shows the heading, the Portfolio KPIs and the widget count', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Widget leaderboard', level: 1})).toBeVisible();
  await expect(host(page).getByRole('list', {name: 'Portfolio KPIs'})).toBeVisible();
  await expect(host(page).getByText('12 widgets · based on the filters above · vs previous 30 days')).toBeVisible();
  await expect(host(page).getByRole('heading', {name: 'Portfolio', level: 2})).toHaveCSS('font-size', '20px');
  await expect(host(page).getByRole('button', {name: /^Learning credits about to expire/})).toBeVisible();
});

test('Source change emits the chosen data source', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:source-change');
  await host(page).getByRole('button', {name: 'Live data'}).click();
  expect(await events()).toEqual([{value: 'live'}]);
});

test('A select in the filter bar emits its filter change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:filter-change');
  await host(page).getByLabel('Widget type').selectOption('action');
  expect(await events()).toEqual([{id: 'type', value: 'action'}]);
});

test('A date range change from the filter bar emits the range filter change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:filter-change');
  const range = {start: '2026-11-21', end: '2026-12-18', dynamicTimeRange: '28d'};
  await emitFrom(page, FILTER_BAR, 'dbp-filter-bar:change', {range});
  expect(await events()).toEqual([{id: 'range', value: range}]);
});

test('Choosing Billing in Source system and pressing Done emits the filter change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:filter-change');
  const sources = page.locator(`${MULTI_SELECT} >> nth=0`);
  const before = await sources.evaluate((el) => el.value);
  await page.getByRole('button', {name: /^Source system/}).click();
  await page.getByRole('checkbox', {name: /^Billing/}).check();
  await page.getByRole('button', {name: 'Done', exact: true}).click();
  const last = (await events()).at(-1);
  expect(last.id).toBe('sources');
  expect([...last.value].sort()).toEqual([...new Set([...before, 'Billing'])].sort());
});

test('Include test traffic emits its filter change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:filter-change');
  await host(page).getByRole('checkbox', {name: 'Include test traffic'}).check();
  expect(await events()).toEqual([{id: 'testTraffic', value: true}]);
});

test('A quick filter keeps only the rows in its health group', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await host(page).getByRole('radio', {name: /^Ignored/}).click();
  await expect(host(page).getByRole('button', {name: /^Account review due/})).toBeVisible();
  await expect(host(page).getByRole('button', {name: /^Resume learning/})).toHaveCount(0);
});

test('Row opens the drawer and closing it returns focus to the row', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const row = host(page).getByRole('button', {name: /^Resume learning/});
  await row.click();
  const drawer = host(page).getByRole('dialog', {name: 'Resume learning'});
  await expect(drawer).toBeVisible();
  await footerClose(page).click();
  await expect(drawer).toBeHidden();
  await expect(row).toBeFocused();
});

test('Escape closes the drawer and returns focus to the row', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const row = host(page).getByRole('button', {name: /^Resume learning/});
  await row.click();
  await expect(host(page).getByRole('dialog', {name: 'Resume learning'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(row).toBeFocused();
});

test('The drawer close button is named Close widget detail and no attribute text leaks into the header', async ({page}) => {
  await openStory(page, ID('row-selected'), {width: 1366});
  await expect(host(page).getByRole('dialog', {name: 'Learning credits about to expire'})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Close widget detail', exact: true})).toBeVisible();
  await expect(host(page).getByText('close-label=')).toHaveCount(0);
});

test('At 390 a row in the mobile list opens the drawer, and closing returns focus to it', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  const row = host(page).getByRole('button', {name: /^Resume learning/});
  await row.click();
  await expect(host(page).getByRole('dialog', {name: 'Resume learning'})).toBeVisible();
  await footerClose(page).click();
  await expect(row).toBeFocused();
});

test('RowSelected starts with the drawer open on the selected widget', async ({page}) => {
  await openStory(page, ID('row-selected'), {width: 1366});
  await expect(host(page).getByRole('dialog', {name: 'Learning credits about to expire'})).toBeVisible();
});

test('Loading keeps the heading and hides the KPI values', async ({page}) => {
  await openStory(page, ID('loading'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Portfolio', level: 2})).toBeVisible();
  await expect(host(page).getByRole('list', {name: 'Portfolio KPIs'})).toHaveCount(0);
});

test('Empty shows the funnel heading and no KPI values', async ({page}) => {
  await openStory(page, ID('empty'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Signal funnel', level: 2})).toBeVisible();
  await expect(host(page).getByRole('list', {name: 'Portfolio KPIs'})).toHaveCount(0);
});

test('Error fails only the funnel; the table still renders', async ({page}) => {
  await openStory(page, ID('error'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Leaderboard', level: 2})).toBeVisible();
  await expect(host(page).getByRole('button', {name: /^Resume learning/})).toBeVisible();
});

test('LongText keeps the long heading and does not overflow at 320', async ({page}) => {
  await openStory(page, ID('long-text'), {width: 320});
  await expect(host(page).getByRole('heading', {name: /Widget leaderboard for every region/})).toBeVisible();
  await expectNoOverflow(page);
});

test('An empty table says no widgets match', async ({page}) => {
  await openStory(page, ID('empty-table'), {width: 1366});
  await expect(host(page).getByText('No widgets match these filters')).toBeVisible();
});

test('Default does not overflow at 320', async ({page}) => {
  await openStory(page, ID('default'), {width: 320});
  await expectNoOverflow(page);
});

test('Desktop at 1366 lays the KPI strip out in six columns and the table fits without scrolling', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  expect(await kpiColumns(page)).toBe(6);
  const scrolls = await host(page).evaluate((el) => {
    const table = el.shadowRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-data-table');
    const region = table.shadowRoot.querySelector('[role="region"]');
    return region.scrollWidth - region.clientWidth;
  });
  expect(scrolls).toBeLessThanOrEqual(0);
});

test('Tablet at 696 lays the KPI strip out in three columns', async ({page}) => {
  await openStory(page, ID('default'), {width: 696});
  expect(await kpiColumns(page)).toBe(3);
});

test('Mobile at 390 lays the KPI strip out in two columns', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  expect(await kpiColumns(page)).toBe(2);
});

test('At 390 the Filters button shows and opens the advanced panel', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  const toggle = host(page).getByRole('button', {name: /^Filters/});
  await expect(toggle).toBeVisible();
  await expect(host(page).getByRole('checkbox', {name: 'Include test traffic'})).toBeHidden();
  await toggle.click();
  await expect(host(page).getByRole('checkbox', {name: 'Include test traffic'})).toBeVisible();
});

test('At 696 there is no Filters button and the advanced panel is visible', async ({page}) => {
  await openStory(page, ID('default'), {width: 696});
  await expect(host(page).getByRole('button', {name: /^Filters/})).toBeHidden();
  await expect(host(page).getByRole('checkbox', {name: 'Include test traffic'})).toBeVisible();
});

test('At 1366 there is no Filters button and the advanced panel is visible', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('button', {name: /^Filters/})).toBeHidden();
  await expect(host(page).getByRole('checkbox', {name: 'Include test traffic'})).toBeVisible();
});

test('Mobile at 390 does not scroll horizontally', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  await expectNoOverflow(page);
});

test('The Signal funnel card shows its description', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Signal funnel', level: 2})).toBeVisible();
  await expect(host(page).getByText('Signals received in the period, followed to completion', {exact: true})).toBeVisible();
});

test('The Leaderboard card shows its description', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Leaderboard', level: 2})).toBeVisible();
  await expect(host(page).getByText('Quick filters and sorting affect this table only', {exact: true})).toBeVisible();
});

test('The Filters button reports aria-expanded and flips when the advanced filters open and close at 390', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  const toggle = host(page).getByRole('button', {name: /^Filters/});
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(host(page).getByRole('checkbox', {name: 'Include test traffic'})).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(host(page).getByRole('checkbox', {name: 'Include test traffic'})).toBeHidden();
});

test('The host is not a size container, the inner root is, and the host keeps 320px+ in a shrink-to-fit parent', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const sizes = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const wrap = document.createElement('div');
    wrap.style.display = 'inline-block';
    host.before(wrap);
    wrap.append(host);
    const root = host.shadowRoot.querySelector('.root');
    return {
      hostType: getComputedStyle(host).containerType,
      rootType: getComputedStyle(root).containerType,
      width: host.getBoundingClientRect().width
    };
  });
  expect(sizes.hostType).toBe('normal');
  expect(sizes.rootType).toBe('inline-size');
  expect(sizes.width).toBeGreaterThanOrEqual(320);
});

test('Selecting a row emits detail-change with its id', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:detail-change');
  await host(page).getByRole('button', {name: /^Resume learning/}).click();
  expect(await events()).toEqual([{id: 'resume_learning'}]);
});

test('Closing the drawer emits detail-change with null', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const row = host(page).getByRole('button', {name: /^Resume learning/});
  const events = await captureEvents(page, 'dbp-leaderboard:detail-change');
  await row.click();
  const drawer = host(page).getByRole('dialog', {name: 'Resume learning'});
  await expect(drawer).toBeVisible();
  await drawer.getByRole('button', {name: 'Close widget detail', exact: true}).click();
  await expect(drawer).toBeHidden();
  expect(await events()).toEqual([{id: 'resume_learning'}, {id: null}]);
  await expect(row).toBeFocused();
});

test('Closing an already closed drawer emits no detail-change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:detail-change');
  await emitFrom(page, 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel', 'dbp-overlay-panel:close', {reason: 'close'});
  expect(await events()).toEqual([]);
});

test('Choosing a quick filter emits quick-filter-change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:quick-filter-change');
  await host(page).getByRole('radio', {name: /^Under-performing/}).click();
  expect(await events()).toEqual([{value: 'under'}]);
});

test('initial.quickFilter starts with that filter checked and the rows filtered', async ({page}) => {
  await openStory(page, ID('quick-filter-seeded'), {width: 1366});
  await expect(host(page).getByRole('radio', {name: /^Under-performing/})).toHaveAttribute('aria-checked', 'true');
  await expect(host(page).getByRole('radio', {name: /^All widgets/})).toHaveAttribute('aria-checked', 'false');
  await expect(host(page).getByRole('button', {name: /^Upgrade available/})).toBeVisible();
  await expect(host(page).getByRole('button', {name: /^Resume learning/})).toHaveCount(0);
});

// Replaces some of the page's `initial` values the way a reload does: a new data object with new values.
const setInitial = (page, initial) =>
  host(page).evaluate(async (el, patch) => {
    el.data = {...el.data, initial: {...el.data.initial, ...patch}};
    await el.updateComplete;
  }, initial);

test("A new initial.quickFilter from the page replaces the user's chip", async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await host(page).getByRole('radio', {name: /^Under-performing/}).click();
  await setInitial(page, {quickFilter: 'dormant'});
  await expect(host(page).getByRole('radio', {name: /^Dormant/})).toHaveAttribute('aria-checked', 'true');
  await expect(host(page).getByRole('radio', {name: /^Under-performing/})).toHaveAttribute('aria-checked', 'false');
});

test("Re-sending the same initial.quickFilter keeps the user's chip", async ({page}) => {
  await openStory(page, ID('quick-filter-seeded'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:quick-filter-change');
  await host(page).getByRole('radio', {name: /^Dormant/}).click();
  await setInitial(page, {quickFilter: 'under'});
  await expect(host(page).getByRole('radio', {name: /^Dormant/})).toHaveAttribute('aria-checked', 'true');
  expect(await events()).toEqual([{value: 'dormant'}]);
});

test('A new initial.selectedId from the page opens that row and null closes it, without emitting detail-change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:detail-change');
  await setInitial(page, {selectedId: 'resume_learning'});
  await expect(host(page).getByRole('dialog', {name: 'Resume learning'})).toBeVisible();
  await setInitial(page, {selectedId: null});
  await expect(host(page).getByRole('dialog', {name: 'Resume learning'})).toBeHidden();
  expect(await events()).toEqual([]);
});

test('An unknown initial.quickFilter falls back to All widgets', async ({page}) => {
  await openStory(page, ID('quick-filter-seeded'), {width: 1366});
  await setInitial(page, {quickFilter: 'no-such-filter'});
  await expect(host(page).getByRole('radio', {name: /^All widgets/})).toHaveAttribute('aria-checked', 'true');
  await expect(host(page).getByRole('radio', {name: /^Under-performing/})).toHaveAttribute('aria-checked', 'false');
});

test('A seed that arrives before the quick filter list applies once the list arrives', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-leaderboard:quick-filter-change');
  const list = await host(page).evaluate((el) => el.data.table.quickFilters);
  // A loading render: no list yet, but the page already sends the seed.
  await host(page).evaluate(async (el) => {
    el.data = {...el.data, table: {...el.data.table, quickFilters: []}, initial: {...el.data.initial, quickFilter: 'under'}};
    await el.updateComplete;
  });
  await expect(host(page).getByRole('radio')).toHaveCount(0);
  await host(page).evaluate(async (el, quickFilters) => {
    el.data = {...el.data, table: {...el.data.table, quickFilters}};
    await el.updateComplete;
  }, list);
  await expect(host(page).getByRole('radio', {name: /^Under-performing/})).toHaveAttribute('aria-checked', 'true');
  expect(await events()).toEqual([]);
});
