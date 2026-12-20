import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow} from './support/components.mjs';
import {navigations, templateData} from './support/pages.mjs';

const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-logs-template';
const story = (name) => `pages-logs--${name}`;
const root = (page) => page.locator(TEMPLATE);
const levelCard = (page, name) => root(page).getByRole('button', {name: new RegExp(`^${name}\\b`)});
const search = (page) => root(page).getByRole('searchbox', {name: 'Filter messages'});
const data = (page) => templateData(page, TEMPLATE);

test('Default sets the document title and renders the template with the default state', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Logs');
  await expect(root(page)).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'Logs', exact: true})).toBeVisible();
  await expect(root(page).getByText('1,642 messages', {exact: true})).toBeVisible();
  await expect(levelCard(page, 'Debug')).toHaveAttribute('aria-pressed', 'false');
  const current = await data(page);
  expect(current.level).toBeNull();
  expect(current.query).toBe('');
  expect(current.table.total).toBe(1642);
  expect(current.table.page).toBe(1);
  expect(current.table.pageCount).toBe(17);
  expect(current.table.sort).toEqual({key: 'created', dir: 'desc'});
  expect(current.table.rows).toHaveLength(100);
});

test('DeepLinked restores the level, the search and the matches on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(levelCard(page, 'Error')).toHaveAttribute('aria-pressed', 'true');
  await expect(search(page)).toHaveValue('timeout');
  await expect(root(page).getByText('8 matching on this page', {exact: true})).toBeVisible();
  await expect(root(page).locator('mark').first()).toHaveText('timeout');

  const current = await data(page);
  expect(current.level).toBe('Error');
  expect(current.query).toBe('timeout');
  expect(current.table.total).toBe(8);
  expect(current.table.rows.length).toBeGreaterThan(0);
  expect(current.table.rows.every((row) => row.level === 'Error' && row.message.includes('timeout'))).toBe(true);
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalid = await data(page);
  expect(await navigations(page)).toEqual([]);
  await expect(root(page).getByText('1,642 messages', {exact: true})).toBeVisible();

  await openStory(page, story('default'));
  expect(await data(page)).toEqual(invalid);
});

test('Empty shows the no-match state, and clearing the filters restores the results on page 1', async ({page}) => {
  await openStory(page, story('empty'));
  await expect(root(page).getByText('No log messages', {exact: true})).toBeVisible();
  await expect(root(page).getByText('No messages match your filter.', {exact: true})).toBeVisible();
  expect((await data(page)).table.rows).toEqual([]);

  await root(page).getByRole('button', {name: 'Clear filters'}).first().click();
  expect((await navigations(page)).at(-1)).toEqual({path: '/logs', query: {}, shallow: true, replace: true});
  // Focus moves to the search box, which reflects the reset text.
  await expect(search(page)).toBeFocused();
  await expect(root(page).getByText('1,642 messages', {exact: true})).toBeVisible();
  const restored = await data(page);
  expect(restored.query).toBe('');
  expect(restored.table.total).toBe(1642);
  expect(restored.table.page).toBe(1);
});

test('Pressing a level card from page 2 drops the page key and resets to page 1', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Next page'}).click();
  await expect.poll(async () => (await data(page)).table.page).toBe(2);
  await levelCard(page, 'Warning').click();
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/logs',
    query: {level: 'Warning'},
    shallow: true,
    replace: false
  });
  await expect(levelCard(page, 'Warning')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await data(page)).table.page).toBe(1);
  const current = await data(page);
  expect(current.level).toBe('Warning');
  expect(current.table.total).toBe(86);
});

test('from InvalidUrl, a level push writes only the level, not the invalid sort or page', async ({page}) => {
  await openStory(page, story('invalid-url'));
  await levelCard(page, 'Warning').click();
  expect(await navigations(page)).toEqual([
    {path: '/logs', query: {level: 'Warning'}, shallow: true, replace: false}
  ]);
  await expect(levelCard(page, 'Warning')).toHaveAttribute('aria-pressed', 'true');
});

test('Pressing the active level again clears it', async ({page}) => {
  await openStory(page, story('default'));
  await levelCard(page, 'Warning').click();
  await levelCard(page, 'Warning').click();
  expect((await navigations(page)).at(-1)).toEqual({path: '/logs', query: {}, shallow: true, replace: false});
  await expect(levelCard(page, 'Warning')).toHaveAttribute('aria-pressed', 'false');
  expect((await data(page)).level).toBeNull();
});

test('a level card takes focus and toggles from the keyboard', async ({page}) => {
  await openStory(page, story('default'));
  const error = levelCard(page, 'Error');
  await error.focus();
  await expect(error).toBeFocused();
  await page.keyboard.press('Enter');
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/logs',
    query: {level: 'Error'},
    shallow: true,
    replace: false
  });
  await expect(error).toBeFocused();
  await expect(error).toHaveAttribute('aria-pressed', 'true');
  expect(await error.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('typing in the search from page 2 records a replace navigation without the page key and resets to page 1', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Next page'}).click();
  await expect.poll(async () => (await data(page)).table.page).toBe(2);
  await search(page).fill('timeout');
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/logs', query: {page: '2'}, shallow: true, replace: false},
    {path: '/logs', query: {q: 'timeout'}, shallow: true, replace: true}
  ]);
  await expect(root(page).getByText('8 matching on this page', {exact: true})).toBeVisible();
  const current = await data(page);
  expect(current.query).toBe('timeout');
  expect(current.table.page).toBe(1);
});

test('sorting by Message records the sort, then flips it on a repeat click', async ({page}) => {
  await openStory(page, story('default'));
  const message = root(page).getByRole('button', {name: 'Message', exact: true});
  await message.click();
  await expect.poll(async () => (await data(page)).table.sort).toEqual({key: 'message', dir: 'asc'});
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/logs',
    query: {sort: 'message:asc'},
    shallow: true,
    replace: false
  });
  await message.click();
  await expect.poll(async () => (await data(page)).table.sort).toEqual({key: 'message', dir: 'desc'});
  expect(await navigations(page)).toHaveLength(2);
  expect((await navigations(page)).at(-1).query).toEqual({sort: 'message:desc'});
});

test('Next page records only the page key and shows page 2', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Next page'}).click();
  expect(await navigations(page)).toEqual([
    {path: '/logs', query: {page: '2'}, shallow: true, replace: false}
  ]);
  await expect(root(page).getByText('Page 2 of 17 · 100 per page', {exact: true})).toBeVisible();
  const current = await data(page);
  expect(current.table.page).toBe(2);
  expect(current.table.rows).toHaveLength(100);
});

test('Refresh reloads the same state without writing the URL', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const before = await data(page);
  await root(page).getByRole('button', {name: 'Refresh', exact: true}).click();
  await expect(root(page).getByText('8 matching on this page', {exact: true})).toBeVisible();
  expect(await navigations(page)).toEqual([]);
  expect(await data(page)).toEqual(before);
});

test('RaceSearch: a slower earlier search never overwrites a newer one', async ({page}) => {
  await openStory(page, story('race-search'));
  await search(page).fill('timeout');
  // The debounced "timeout" search is recorded; its answer takes 1500 ms.
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/logs', query: {q: 'timeout'}, shallow: true, replace: true}
  ]);
  await search(page).fill('retry');
  await expect.poll(() => navigations(page)).toHaveLength(2);
  // Wait past the slow "timeout" answer: it must not replace the newer list.
  await page.waitForTimeout(2000);
  await expect(search(page)).toHaveValue('retry');
  const current = await data(page);
  expect(current.query).toBe('retry');
  expect(current.table.rows.length).toBeGreaterThan(0);
  expect(current.table.rows.every((row) => row.message.toLowerCase().includes('retry'))).toBe(true);
  expect(current.table.rows.some((row) => row.message.toLowerCase().includes('timeout'))).toBe(false);
  await expect(root(page).getByText(`${current.table.total} matching on this page`, {exact: true})).toBeVisible();
  await expect(root(page).locator('mark').first()).toHaveText(/^retry$/i);
});

test('Back restores the earlier loader state after a level change', async ({page}) => {
  await openStory(page, story('default'));
  // The page's own loaded state and result, captured before the level change.
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    window.__defaultLoad = {state: element.state, result: element.result};
  });
  await levelCard(page, 'Error').click();
  await expect(levelCard(page, 'Error')).toHaveAttribute('aria-pressed', 'true');
  // Back: the router delivers the earlier loader data again.
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      ...window.__defaultLoad,
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/logs'
    });
  });
  await expect(levelCard(page, 'Error')).toHaveAttribute('aria-pressed', 'false');
  await expect(root(page).getByText('1,642 messages', {exact: true})).toBeVisible();
  expect((await data(page)).level).toBeNull();
  expect(await navigations(page)).toHaveLength(1);
});

test('Default at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expectNoOverflow(page, TEMPLATE);
  await expect(root(page).getByRole('heading', {name: 'Logs', exact: true})).toBeVisible();
});
