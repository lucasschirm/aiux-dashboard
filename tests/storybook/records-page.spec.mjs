import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow} from './support/components.mjs';
import {navigations, templateData} from './support/pages.mjs';

const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-records-template';
const BASE_PATH = '/aiux/dashboard-boilerplate';
const story = (name) => `pages-records--${name}`;
const root = (page) => page.locator(TEMPLATE);
const data = (page) => templateData(page, TEMPLATE);
const viewButton = (page) => root(page).getByRole('button', {name: /View:/});
const userField = (page) => root(page).getByLabel('User', {exact: true}).first();

// The count in "N matching conversations" or "N conversations", as a number.
const countOf = (text) => Number(text.replace(/[^\d]/g, ''));

test('Default sets the document title and renders the template with the default state', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Records');
  await expect(root(page)).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'Records', exact: true})).toBeVisible();
  await expect(viewButton(page)).toContainText('All conversations');
  const current = await data(page);
  expect(current.viewId).toBe('all');
  expect(current.applied).toEqual({id: '', user: '', agent: '', state: '', timeframe: ''});
  expect(current.chips).toEqual([]);
  expect(current.results.state).toBe('ready');
  expect(current.results.rows).toHaveLength(25);
  expect(current.pagination).toEqual({page: 1, pageCount: 10, pageSize: 25});
  expect(current.density).toBe('table');
});

test('DeepLinked restores the filters and the chips on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(root(page).getByRole('button', {name: /Remove filter State/})).toBeVisible();
  await expect(root(page).getByText('State: Faulted', {exact: true})).toBeVisible();
  await expect(root(page).locator('x-2350307-dashboar-dashboard-boilerplate-applied-filters').getByText('Last 7 days', {exact: true})).toBeVisible();
  const current = await data(page);
  expect(current.applied.state).toBe('faulted');
  expect(current.applied.timeframe).toBe('7');
  expect(current.results.rows.length).toBeGreaterThan(0);
  expect(current.results.rows.every((row) => row.state === 'faulted')).toBe(true);
  expect(await navigations(page)).toEqual([]);
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalid = await data(page);
  expect(await navigations(page)).toEqual([]);
  expect(invalid.pagination).toEqual({page: 1, pageCount: 10, pageSize: 25});
  expect(invalid.applied).toEqual({id: '', user: '', agent: '', state: '', timeframe: ''});

  await openStory(page, story('default'));
  expect(await data(page)).toEqual(invalid);
});

test('Empty shows the no-match state, and clearing the filters restores the results on page 1', async ({page}) => {
  await openStory(page, story('empty'));
  await expect(root(page).getByText('No conversations match these filters', {exact: true})).toBeVisible();
  expect((await data(page)).results.rows).toEqual([]);

  await root(page).getByRole('button', {name: 'Clear filters'}).click();
  expect((await navigations(page)).at(-1)).toEqual({path: '/records', query: {}, shallow: true, replace: false});
  await expect(root(page).getByRole('heading', {name: 'Records', exact: true})).toBeVisible();
  const restored = await data(page);
  expect(restored.applied.id).toBe('');
  expect(restored.results.rows).toHaveLength(25);
  expect(restored.pagination.page).toBe(1);
});

test('SavedView shows the view as current with the filters it stands for', async ({page}) => {
  await openStory(page, story('saved-view'));
  await expect(viewButton(page)).toContainText('CX agent · open');
  const current = await data(page);
  expect(current.viewId).toBe('cx');
  expect(current.applied.agent).toBe('cx');
  expect(current.applied.state).toBe('open');
  expect(current.results.rows.every((row) => row.state === 'open')).toBe(true);
  expect(await navigations(page)).toEqual([]);
});

test('Applying a user filter with Enter records a push navigation and clears the saved view', async ({page}) => {
  await openStory(page, story('default'));
  await userField(page).fill('lucas.s');
  await page.keyboard.press('Enter');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/records', query: {user: 'lucas.s'}, shallow: true, replace: false}
  ]);
  await expect(viewButton(page)).toContainText('Custom (unsaved)');
  const current = await data(page);
  expect(current.applied.user).toBe('lucas.s');
  expect(current.viewId).toBe('');
  expect(current.pagination.page).toBe(1);
});

test('Choosing a saved view records its query and marks it current', async ({page}) => {
  await openStory(page, story('default'));
  await viewButton(page).click();
  await page.getByRole('menuitemradio', {name: /Faulted this week/}).click();
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/records', query: {state: 'faulted', days: '7', view: 'faulted'}, shallow: true, replace: false}
  ]);
  await expect(viewButton(page)).toContainText('Faulted this week');
  const current = await data(page);
  expect(current.viewId).toBe('faulted');
  expect(current.applied).toMatchObject({state: 'faulted', timeframe: '7'});
  expect(current.results.rows.every((row) => row.state === 'faulted')).toBe(true);
});

test('Saving the filters as a view makes the new view current', async ({page}) => {
  await openStory(page, story('default'));
  await userField(page).fill('lucas.s');
  await page.keyboard.press('Enter');
  await expect.poll(() => navigations(page)).toHaveLength(1);
  await viewButton(page).click();
  await page.getByRole('menuitem', {name: /Save current filters as view/}).click();
  await expect(viewButton(page)).toContainText('View 5');
  const current = await data(page);
  expect(current.viewId).toBe('view-1');
  expect(current.applied.user).toBe('lucas.s');
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/records',
    query: {user: 'lucas.s', view: 'view-1'},
    shallow: true,
    replace: false
  });
});

test('Next page records only the page key and shows page 2', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Next page', exact: true}).click();
  expect(await navigations(page)).toEqual([{path: '/records', query: {page: '2'}, shallow: true, replace: false}]);
  const current = await data(page);
  expect(current.pagination.page).toBe(2);
  expect(current.results.rows).toHaveLength(25);
});

test('Rows per page records the size and resets to page 1', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('combobox', {name: /rows per page/i}).selectOption('100');
  await expect.poll(() => navigations(page)).toEqual([{path: '/records', query: {size: '100'}, shallow: true, replace: false}]);
  const current = await data(page);
  expect(current.pagination).toEqual({page: 1, pageCount: 3, pageSize: 100});
  expect(current.results.rows).toHaveLength(100);
});

test('A row link opens the detail route', async ({page}) => {
  await openStory(page, story('default'));
  const {id} = (await data(page)).results.rows[0];
  const link = root(page).locator(`table a[href$="/records/${id}"]`).first();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', `${BASE_PATH}/records/${id}`);
});

test('Typing a draft sets resultCount to the number the same filter applies', async ({page}) => {
  await openStory(page, story('default'));
  await userField(page).fill('lucas.s');
  await expect.poll(async () => (await data(page)).resultCount).not.toBeNull();
  const draftCount = (await data(page)).resultCount;
  expect(typeof draftCount).toBe('number');

  await page.keyboard.press('Enter');
  await expect.poll(async () => (await data(page)).applied.user).toBe('lucas.s');
  const applied = await data(page);
  expect(countOf(applied.results.countText)).toBe(draftCount);
});

test('Density survives a reload of the story', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Cards', exact: true}).click();
  await expect.poll(async () => (await data(page)).density).toBe('cards');
  await openStory(page, story('default'));
  await expect(root(page).getByRole('button', {name: 'Cards', exact: true})).toHaveAttribute('aria-pressed', 'true');
  expect((await data(page)).density).toBe('cards');
});

test('Back restores the earlier loader state after a filter change', async ({page}) => {
  await openStory(page, story('default'));
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    window.__defaultLoad = {state: element.state, result: element.result};
  });
  await userField(page).fill('lucas.s');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await data(page)).applied.user).toBe('lucas.s');
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      ...window.__defaultLoad,
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/records'
    });
  });
  await expect.poll(async () => (await data(page)).applied.user).toBe('');
  expect((await data(page)).results.rows).toHaveLength(25);
  expect(await navigations(page)).toHaveLength(1);
});

test('a slower earlier draft count never replaces a newer one, and the typed draft survives the update', async ({page}) => {
  await openStory(page, story('stale-count'));
  const field = userField(page);
  await field.fill('lucas');
  // The first count (1500 ms) is still pending when the second draft is typed; the second answers at once.
  await field.fill('lucas.s');
  await expect.poll(async () => (await data(page)).resultCount).not.toBeNull();
  const shown = (await data(page)).resultCount;
  // Wait past the slow answer: it must not replace the newer count.
  await page.waitForTimeout(1800);
  expect((await data(page)).resultCount).toBe(shown);
  // The typed text is still in the field after the count updates (the filter form keeps its draft).
  await expect(field).toHaveValue('lucas.s');

  await page.keyboard.press('Enter');
  await expect.poll(async () => (await data(page)).applied.user).toBe('lucas.s');
  expect(countOf((await data(page)).results.countText)).toBe(shown);
});

test('Typing in the mobile search replaces the history entry, once per typing burst', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  const search = root(page).getByRole('searchbox', {name: 'User'});
  await search.fill('lucas');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/records', query: {user: 'lucas'}, shallow: true, replace: true}
  ]);
  await search.fill('lucas.s');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/records', query: {user: 'lucas'}, shallow: true, replace: true},
    {path: '/records', query: {user: 'lucas.s'}, shallow: true, replace: true}
  ]);
  expect((await data(page)).applied.user).toBe('lucas.s');
});

test('Apply on the desktop form still pushes a history entry', async ({page}) => {
  await openStory(page, story('default'));
  await userField(page).fill('lucas.s');
  await page.keyboard.press('Enter');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/records', query: {user: 'lucas.s'}, shallow: true, replace: false}
  ]);
});

test('A filter typed in another case still reads as the saved view it was saved as', async ({page}) => {
  await openStory(page, story('default'));
  await userField(page).fill('Lucas.S');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await data(page)).applied.user).toBe('Lucas.S');
  await viewButton(page).click();
  await page.getByRole('menuitem', {name: /Save current filters as view/}).click();
  await expect.poll(async () => (await data(page)).viewId).toBe('view-1');
  await expect(viewButton(page)).toContainText('View 5');
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/records',
    query: {user: 'Lucas.S', view: 'view-1'},
    shallow: true,
    replace: false
  });
});

test('A push made while the reload after Save view runs keeps the new view', async ({page}) => {
  await openStory(page, story('save-then-page'));
  await viewButton(page).click();
  await page.getByRole('menuitem', {name: /Save current filters as view/}).click();
  await expect.poll(() => navigations(page)).toHaveLength(1);
  // The reload that lists view-1 is still waiting (1500 ms). The pagination controls are disabled while loading, so
  // the push is made on the page itself: it must still know the view.
  await expect(root(page).getByRole('button', {name: 'Next page', exact: true})).toHaveAttribute('aria-disabled', 'true');
  await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.setUrlState({page: 2}));
  await expect.poll(() => navigations(page)).toHaveLength(2);
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/records',
    query: {user: 'Lucas.S', view: 'view-1', page: '2'},
    shallow: true,
    replace: false
  });
});

test('One matching conversation reads in the singular', async ({page}) => {
  await openStory(page, story('one-match'));
  await expect(root(page).getByText('1 matching conversation', {exact: true})).toBeVisible();
  const current = await data(page);
  expect(current.results.countText).toBe('1 matching conversation');
  expect(current.results.rows).toHaveLength(1);
  expect(await navigations(page)).toEqual([]);
});

test('A saved view the list does not have is dropped by the next push', async ({page}) => {
  await openStory(page, story('unknown-view'));
  expect((await data(page)).viewId).toBe('all');
  expect(await navigations(page)).toEqual([]);
  await root(page).getByRole('button', {name: 'Next page', exact: true}).click();
  expect(await navigations(page)).toEqual([{path: '/records', query: {page: '2'}, shallow: true, replace: false}]);
  expect((await data(page)).pagination.page).toBe(2);
});

test('Default at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expectNoOverflow(page, TEMPLATE);
  await expect(root(page).getByRole('heading', {name: 'Records', exact: true})).toBeVisible();
});
