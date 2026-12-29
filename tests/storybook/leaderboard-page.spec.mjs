import {expect, test} from '@playwright/test';
import {expectNoOverflow, tabTo} from './support/components.mjs';
import {openStory} from './support/story.mjs';
import {navigations, templateData} from './support/pages.mjs';

const PAGE = 'x-2350307-dashboar-dashboard-boilerplate-leaderboard-page';
const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-leaderboard-template';
const FILTER_BAR = 'x-2350307-dashboar-dashboard-boilerplate-filter-bar';
const BASE_PATH = '/aiux/dashboard-boilerplate';
const story = (name) => `pages-leaderboard--${name}`;
const template = (page) => page.locator(TEMPLATE);
const data = (page) => templateData(page, TEMPLATE);
const chip = (page, name) => template(page).getByRole('radio', {name: new RegExp(`^${name}`)});
const row = (page, name) => template(page).getByRole('button', {name: new RegExp(`^${name}`)});
const drawer = (page, name) => template(page).getByRole('dialog', {name});
const closeDrawer = (page, name) => drawer(page, name).getByRole('button', {name: 'Close widget detail', exact: true});
const multi = (page, label) => template(page).getByRole('combobox', {name: label});
const option = (page, label, name) =>
  template(page).getByRole('listbox', {name: label}).getByRole('option', {name: new RegExp(`^${name}`)});
// Opens a filter's list and picks one option; each pick applies at once.
const pick = async (page, label, name) => {
  await multi(page, label).click();
  await option(page, label, name).click();
};
const lastNavigation = async (page) => (await navigations(page)).at(-1);

// Dispatches the filter bar's change, as its date range picker and selects do when a value is applied.
const dispatchFilterBar = (page, detail) =>
  page.evaluate(
    ({tag, bar, payload}) => {
      const host = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
      host.shadowRoot
        .querySelector(bar)
        .dispatchEvent(new CustomEvent('dbp-filter-bar:change', {detail: payload, bubbles: true, composed: true}));
    },
    {tag: TEMPLATE, bar: FILTER_BAR, payload: detail}
  );

test('Default sets the document title and renders the template with the default state', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await expect(page).toHaveTitle('Leaderboard');
  await expect(template(page)).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Widget leaderboard', level: 1})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Leaderboard', level: 2})).toBeVisible();
  await expect(chip(page, 'All widgets')).toHaveAttribute('aria-checked', 'true');
  const current = await data(page);
  expect(current.source.mode).toBe('sample');
  expect(current.filters.range.dynamicTimeRange).toBe('last-28');
  expect(current.filters.sources.value).toEqual(['Now Learning', 'Customer Service']);
  expect(current.filters.jtbd.value).toEqual(['learn']);
  expect(current.table.rows.length).toBe(15);
  expect(await navigations(page)).toEqual([]);
});

test('DeepLinked restores the URL state on first paint and opens the drawer on the widget', async ({page}) => {
  await openStory(page, story('deep-linked'), {width: 1366});
  await expect(chip(page, 'Under-performing')).toHaveAttribute('aria-checked', 'true');
  await expect(chip(page, 'All widgets')).toHaveAttribute('aria-checked', 'false');
  await expect(drawer(page, 'Learning path update')).toBeVisible();
  const current = await data(page);
  expect(current.initial).toEqual({selectedId: 'learning_path_update', quickFilter: 'under'});
  expect(await navigations(page)).toEqual([]);
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  const defaults = await data(page);

  const {errors} = await openStory(page, story('invalid-url'), {width: 1366});
  expect(errors).toEqual([]);
  expect(await data(page)).toEqual(defaults);
  await expect(chip(page, 'All widgets')).toHaveAttribute('aria-checked', 'true');
  expect((await data(page)).initial.selectedId).toBeNull();
  expect(await navigations(page)).toEqual([]);
});

test('Empty shows the empty table for a filter set with no widgets', async ({page}) => {
  await openStory(page, story('empty'), {width: 1366});
  await expect(template(page).getByText('No widgets match these filters', {exact: true})).toBeVisible();
  expect((await data(page)).table.rows).toEqual([]);
  expect((await data(page)).kpis.items.find((item) => item.format === 'percent').value).toBeNull();
});

test('Empty shows Clear filters, and clearing records the default query and restores the rows and page 1 of the view', async ({page}) => {
  await openStory(page, story('empty'), {width: 1366});
  expect((await data(page)).table.filtered).toBe(true);
  // Enter on the button: the page resets, the rows return, and focus lands on the All widgets chip.
  await template(page).getByRole('button', {name: 'Clear filters', exact: true}).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {}, shallow: true, replace: false}
  ]);
  await expect(chip(page, 'All widgets')).toBeFocused();
  await expect(template(page).getByText('No widgets match these filters', {exact: true})).toHaveCount(0);
  const current = await data(page);
  expect(current.table.rows.length).toBe(15);
  expect(current.table.filtered).toBe(false);
  expect(current.filters.sources.value).toEqual(['Now Learning', 'Customer Service']);
  expect(current.filters.jtbd.value).toEqual(['learn']);
  expect(current.filters.selects.find((select) => select.id === 'type').value).toBe('all');
  await expect(chip(page, 'All widgets')).toHaveAttribute('aria-checked', 'true');
  await expect(template(page).getByRole('button', {name: 'Clear filters', exact: true})).toHaveCount(0);
});

test('Clear filters resets the range and the quick filter and keeps the source mode', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await dispatchFilterBar(page, {range: {start: '2026-12-12', end: '2026-12-18', dynamicTimeRange: 'last-7'}});
  await expect.poll(() => navigations(page)).toHaveLength(1);
  await template(page).getByRole('button', {name: 'Live data'}).click();
  await expect(template(page).getByText('Partial', {exact: true})).toBeVisible();
  await chip(page, 'Under-performing').click();
  await expect(chip(page, 'Under-performing')).toHaveAttribute('aria-checked', 'true');
  expect(await navigations(page)).toHaveLength(3);
  // The action shows only on an empty table, so this sends the template's clear event directly.
  await template(page).evaluate((el) => {
    el.dispatchEvent(new CustomEvent('dbp-leaderboard:clear-filters', {bubbles: true, composed: true, detail: {}}));
  });
  await expect.poll(() => navigations(page)).toHaveLength(4);
  expect(await lastNavigation(page)).toEqual({path: '/leaderboard', query: {source: 'live'}, shallow: true, replace: false});
  await expect(chip(page, 'All widgets')).toHaveAttribute('aria-checked', 'true');
  const current = await data(page);
  expect(current.source.mode).toBe('live');
  expect(current.filters.range.dynamicTimeRange).toBe('last-28');
  expect(current.table.rows.length).toBe(15);
});

test('Live shows the partial notice and the live source is marked in the template', async ({page}) => {
  await openStory(page, story('live'), {width: 1366});
  await expect(template(page).getByText('Partial', {exact: true})).toBeVisible();
  await expect(template(page).getByRole('button', {name: 'Live data'})).toHaveAttribute('aria-pressed', 'true');
  const current = await data(page);
  expect(current.source.mode).toBe('live');
  expect(current.source.notice.type).toBe('warning');
});

test('Choosing Live data records the source in the URL as a history entry', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await template(page).getByRole('button', {name: 'Live data'}).click();
  await expect(template(page).getByText('Partial', {exact: true})).toBeVisible();
  expect(await navigations(page)).toEqual([{path: '/leaderboard', query: {source: 'live'}, shallow: true, replace: false}]);
  expect((await data(page)).source.mode).toBe('live');
});

test('A quick filter records quick with replace and narrows the rows', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await chip(page, 'Under-performing').click();
  await expect(chip(page, 'Under-performing')).toHaveAttribute('aria-checked', 'true');
  expect(await navigations(page)).toEqual([
    {path: '/leaderboard', query: {quick: 'under'}, shallow: true, replace: true}
  ]);
  await expect(row(page, 'Learning path update')).toBeVisible();
  await expect(row(page, 'Resume learning')).toHaveCount(0);
  expect((await data(page)).initial.quickFilter).toBe('under');
});

test('A quick filter takes focus and is chosen from the keyboard', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  // A radio group takes one tab stop (the checked chip); the arrow keys move the choice.
  const ignored = chip(page, 'Ignored');
  await tabTo(page, chip(page, 'All widgets'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(ignored).toBeFocused();
  await expect(ignored).toHaveAttribute('aria-checked', 'true');
  expect((await lastNavigation(page))).toEqual({path: '/leaderboard', query: {quick: 'ignored'}, shallow: true, replace: true});
  expect(await ignored.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Opening a row records widget with replace; closing the drawer records an empty query', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await row(page, 'Resume learning').click();
  await expect(drawer(page, 'Resume learning')).toBeVisible();
  expect(await navigations(page)).toEqual([
    {path: '/leaderboard', query: {widget: 'resume_learning'}, shallow: true, replace: true}
  ]);
  expect((await data(page)).initial.selectedId).toBe('resume_learning');

  await closeDrawer(page, 'Resume learning').click();
  await expect(drawer(page, 'Resume learning')).toBeHidden();
  expect(await lastNavigation(page)).toEqual({path: '/leaderboard', query: {}, shallow: true, replace: true});
  expect((await data(page)).initial.selectedId).toBeNull();
});

test('The drawer offers Edit widget in Admin with the widget key as an Admin condition', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await row(page, 'Resume learning').click();
  await expect(template(page).getByRole('link', {name: 'Edit widget in Admin', exact: true})).toHaveAttribute(
    'href',
    `${BASE_PATH}/admin?tab=widgets&query=key%3Aequals%3Aresume_learning`
  );
});

test('A Back-style loader delivery with another widget opens that drawer', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  // The page's own loader state and result, before any drawer is open.
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    window.__defaultLoad = {state: element.state, result: element.result};
  });
  await row(page, 'Resume learning').click();
  await expect(drawer(page, 'Resume learning')).toBeVisible();
  // Back: the router delivers the loader data of a URL that names another widget.
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      ...window.__defaultLoad,
      state: {...window.__defaultLoad.state, widget: 'case_awaiting'},
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/leaderboard'
    });
  });
  await expect(drawer(page, 'Case awaiting your info')).toBeVisible();
  await expect(drawer(page, 'Resume learning')).toBeHidden();
  expect((await data(page)).initial.selectedId).toBe('case_awaiting');
  expect(await navigations(page)).toHaveLength(1);
});

test('Choosing a range from the filter bar records the range param', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await dispatchFilterBar(page, {range: {start: '2026-12-12', end: '2026-12-18', dynamicTimeRange: 'last-7'}});
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {range: 'last-7'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).filters.range.dynamicTimeRange).toBe('last-7');
  await expect(template(page).getByText(/ · vs previous 7 days$/)).toBeVisible();
});

test('A custom date span from the filter bar records the span as the range param', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await dispatchFilterBar(page, {range: {start: '2026-12-01', end: '2026-12-10', dynamicTimeRange: ''}});
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {range: '2026-12-01..2026-12-10'}, shallow: true, replace: false}
  ]);
  await expect(template(page).getByText(/ · vs previous 10 days$/)).toBeVisible();
});

test('The Portfolio meta compares with the previous 28 days at the default range, from the page data', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  expect((await data(page)).kpis.periodText).toBe('vs previous 28 days');
  await expect(template(page).getByText('15 widgets · based on the filters above · vs previous 28 days', {exact: true})).toBeVisible();
});

test('Choosing a widget type records type in the URL and reloads the rows', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await template(page).getByLabel('Widget type').selectOption('action');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {type: 'action'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).filters.selects.find((select) => select.id === 'type').value).toBe('action');
});

test('Choosing an audience records audience in the URL as a history entry', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await template(page).getByLabel('Audience').selectOption('internal');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {audience: 'internal'}, shallow: true, replace: false}
  ]);
});

test('Adding a source records the sources in the URL with the existing ones', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await pick(page, 'Source system', 'Billing');
  await expect.poll(() => navigations(page)).toHaveLength(1);
  const [{query}] = await navigations(page);
  expect(query.sources.split(',').sort()).toEqual(['Billing', 'Customer Service', 'Now Learning']);
  expect(query.test).toBeUndefined();
});

test('Two picks in Source system are one history entry and both load', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  const before = (await data(page)).table.rows.length;
  await pick(page, 'Source system', 'Store');
  await option(page, 'Source system', 'Marketing').click();
  await expect.poll(() => navigations(page)).toHaveLength(2);
  const [first, second] = await navigations(page);
  expect([first.replace, second.replace]).toEqual([false, true]);
  expect(second.query.sources).toBe('Now Learning,Customer Service,Store,Marketing');
  expect((await data(page)).filters.sources.value).toEqual(['Now Learning', 'Customer Service', 'Store', 'Marketing']);
  await expect.poll(async () => (await data(page)).table.rows.length).toBeGreaterThan(before);
  // The list stayed open through both reloads.
  await expect(multi(page, 'Source system')).toHaveAttribute('aria-expanded', 'true');
});

test('Clear selection at the default URL writes nothing, and the next pick adds an entry', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await multi(page, 'Source system').click();
  await template(page).getByRole('button', {name: 'Clear selection', exact: true}).click();
  expect((await data(page)).filters.sources.value).toEqual([]);
  expect(await navigations(page)).toEqual([]);
  await option(page, 'Source system', 'Store').click();
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {sources: 'Store'}, shallow: true, replace: false}
  ]);
});

test('A pick in Source system, one in JTBD and one in Source system are three entries', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await pick(page, 'Source system', 'Store');
  await page.keyboard.press('Escape');
  await pick(page, 'JTBD', 'Support');
  await page.keyboard.press('Escape');
  await pick(page, 'Source system', 'Billing');
  await expect.poll(() => navigations(page)).toHaveLength(3);
  expect((await navigations(page)).map((navigation) => navigation.replace)).toEqual([false, false, false]);
});

test('Another control that writes the URL ends the run', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await pick(page, 'Source system', 'Store');
  await page.keyboard.press('Escape');
  await chip(page, 'Under-performing').click();
  await pick(page, 'Source system', 'Billing');
  await expect.poll(() => navigations(page)).toHaveLength(3);
  expect((await navigations(page)).map((navigation) => navigation.replace)).toEqual([false, true, false]);
});

test('After new loader data the next pick adds an entry', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    window.__defaultLoad = {state: element.state, result: element.result};
  });
  await pick(page, 'Source system', 'Store');
  await page.keyboard.press('Escape');
  // Back: the router delivers the loader data of the earlier URL.
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      ...window.__defaultLoad,
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/leaderboard'
    });
  });
  await expect.poll(async () => (await data(page)).filters.sources.value).toEqual(['Now Learning', 'Customer Service']);
  await pick(page, 'Source system', 'Billing');
  await expect.poll(() => navigations(page)).toHaveLength(2);
  expect((await navigations(page)).map((navigation) => navigation.replace)).toEqual([false, false]);
});

test('At 390px the sheet applies one change on Done', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await template(page).getByRole('button', {name: /^Filters/}).click();
  await template(page).getByRole('button', {name: /^Source system/}).click();
  await template(page).getByRole('checkbox', {name: /^Store/}).check();
  await template(page).getByRole('checkbox', {name: /^Billing/}).check();
  expect(await navigations(page)).toEqual([]);
  await template(page).getByRole('button', {name: 'Done · 4 selected', exact: true}).click();
  await expect.poll(() => navigations(page)).toHaveLength(1);
  expect((await lastNavigation(page)).replace).toBe(false);
});

test('Include test traffic records test in the URL', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await template(page).getByRole('checkbox', {name: 'Include test traffic'}).check();
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {test: 'true'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).filters.testTraffic).toBe(true);
});

test('Default at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expectNoOverflow(page, TEMPLATE);
  await expect(template(page).getByRole('heading', {name: 'Widget leaderboard', level: 1})).toBeVisible();
  // The page element stays a display: contents wrapper around the one template.
  await expect(page.locator(PAGE)).toHaveCSS('display', 'contents');
});

test('An unknown widget in the URL is not written back by the next push', async ({page}) => {
  await openStory(page, story('invalid-url'), {width: 1366});
  expect(await navigations(page)).toEqual([]);
  // The URL names widget=nope, which no loaded row has: a type change pushes the query without it.
  await template(page).getByLabel('Widget type').selectOption('action');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/leaderboard', query: {type: 'action'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).initial.selectedId).toBeNull();
});

test('A quick filter push from the unknown-widget URL also drops widget', async ({page}) => {
  await openStory(page, story('invalid-url'), {width: 1366});
  await chip(page, 'Under-performing').click();
  await expect(chip(page, 'Under-performing')).toHaveAttribute('aria-checked', 'true');
  expect(await navigations(page)).toEqual([
    {path: '/leaderboard', query: {quick: 'under'}, shallow: true, replace: true}
  ]);
});

test('Opening a row and closing the drawer keep the loaded result: no reload', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await expect(row(page, 'Resume learning')).toBeVisible();
  await page.evaluate(() => {
    window.__loadedBefore = document.querySelector('#storybook-root').firstElementChild.result;
  });
  await row(page, 'Resume learning').click();
  await expect(drawer(page, 'Resume learning')).toBeVisible();
  await closeDrawer(page, 'Resume learning').click();
  await expect(drawer(page, 'Resume learning')).toBeHidden();
  await chip(page, 'Under-performing').click();
  await expect(chip(page, 'Under-performing')).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result === window.__loadedBefore)).toBe(true);
});

test('A filter that the data depends on reloads: the loaded result is replaced', async ({page}) => {
  await openStory(page, story('default'), {width: 1366});
  await expect(row(page, 'Resume learning')).toBeVisible();
  await page.evaluate(() => {
    window.__loadedBefore = document.querySelector('#storybook-root').firstElementChild.result;
  });
  await template(page).getByLabel('Widget type').selectOption('action');
  await expect.poll(() => page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result === window.__loadedBefore)).toBe(false);
});

test('One widget in the portfolio reads in the singular with the period text', async ({page}) => {
  await openStory(page, story('one-widget'), {width: 1366});
  await expect(template(page).getByText('1 widget · based on the filters above · vs previous 28 days', {exact: true})).toBeVisible();
  await expect(template(page).getByText('1 widgets', {exact: false})).toHaveCount(0);
  expect((await data(page)).table.rows.length).toBe(1);
  const [only] = (await data(page)).table.rows;
  await expect(row(page, only.name)).toBeVisible();
});
