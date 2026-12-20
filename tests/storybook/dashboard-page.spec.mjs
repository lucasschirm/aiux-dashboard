import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {navigations} from './support/pages.mjs';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-demo-page';
const BASE_PATH = '/aiux/dashboard-boilerplate';
const story = (name) => `pages-shared-dashboard-page--${name}`;
const demo = (page) => page.locator(TAG);
const items = (page) => demo(page).getByRole('listitem').allTextContents();
const levelA = (page) => demo(page).getByRole('button', {name: 'Level a'});
const FIRST_FIVE = ['Entry 1', 'Entry 2', 'Entry 3', 'Entry 4', 'Entry 5'];

// Delivers loader data to the mounted element, as the router does on Back.
function deliverLoaderData(page, loaderData) {
  const data = {
    error: false,
    params: {},
    basePath: BASE_PATH,
    pagePath: '/demo',
    ...loaderData
  };
  return page.evaluate((payload) => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData(payload);
  }, data);
}

test('Default sets the document title from the page', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Demo page');
  await expect(demo(page).getByRole('heading', {name: 'Demo page'})).toBeVisible();
  await expect(demo(page).getByText('Page 1 of 5', {exact: true})).toBeVisible();
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await items(page)).toEqual(FIRST_FIVE);
});

test('DeepLinked restores level b and page 2 on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(demo(page).getByText('Page 2 of 3', {exact: true})).toBeVisible();
  expect(await items(page)).toEqual(['Entry 12', 'Entry 14', 'Entry 16', 'Entry 18', 'Entry 20']);
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalidItems = await items(page);
  await expect(demo(page).getByText('Page 1 of 5', {exact: true})).toBeVisible();
  expect(await navigations(page)).toEqual([]);

  await openStory(page, story('default'));
  expect(await items(page)).toEqual(invalidItems);
});

test('a loader failure shows the alert and no entries', async ({page}) => {
  const {errors} = await openStory(page, story('load-error'));
  expect(errors).toEqual([]);
  await expect(demo(page).getByRole('heading', {name: 'Demo page'})).toBeVisible();
  await expect(demo(page).getByRole('alert')).toHaveText('Could not load the entries.');
  expect(await items(page)).toEqual([]);
});

test('a failing reload sets the alert and keeps the previous entries', async ({page}) => {
  await openStory(page, story('default'));
  await demo(page).getByRole('button', {name: 'Break the next load'}).click();
  await expect(demo(page).getByRole('alert')).toHaveText('Could not load the entries.');
  expect(await items(page)).toEqual(FIRST_FIVE);
  expect(await navigations(page)).toEqual([
    {path: '/demo', query: {fail: 'true'}, shallow: true, replace: false}
  ]);
});

test('Level a records a shallow navigation and resets page to 1', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await levelA(page).click();
  expect(await navigations(page)).toEqual([
    {path: '/demo', query: {level: 'a'}, shallow: true, replace: false}
  ]);
  await expect(demo(page).getByText('Page 1 of 3', {exact: true})).toBeVisible();
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'true');
});

test('choosing the level already in the URL writes no history entry', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await levelA(page).click();
  await levelA(page).click();
  expect(await navigations(page)).toHaveLength(1);
  await expect(demo(page).getByText('Page 1 of 3', {exact: true})).toBeVisible();
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'true');
});

test('Next page records only the page key', async ({page}) => {
  await openStory(page, story('default'));
  await demo(page).getByRole('button', {name: 'Next page'}).click();
  expect(await navigations(page)).toEqual([
    {path: '/demo', query: {page: '2'}, shallow: true, replace: false}
  ]);
  await expect(demo(page).getByText('Page 2 of 5', {exact: true})).toBeVisible();
});

test('a search records a replace navigation and resets page to 1', async ({page}) => {
  await openStory(page, story('default'));
  const search = demo(page).getByRole('searchbox');
  await search.fill('Entry 2');
  await search.press('Enter');
  // The search event arrives asynchronously; wait for its navigation.
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/demo', query: {q: 'Entry 2'}, shallow: true, replace: true}
  ]);
  await expect(demo(page).getByText('Page 1 of 2', {exact: true})).toBeVisible();
});

test('a slower earlier search never overwrites a newer one', async ({page}) => {
  await openStory(page, story('race'));
  const search = demo(page).getByRole('searchbox');
  await search.fill('Entry 1');
  await search.press('Enter');
  await search.fill('Entry 24');
  await search.press('Enter');
  await expect(demo(page).getByRole('listitem')).toHaveText(['Entry 24']);
  // The first search answers after 400 ms; it must still not replace the list.
  await page.waitForTimeout(600);
  expect(await items(page)).toEqual(['Entry 24']);
  expect(await search.inputValue()).toBe('Entry 24');
});

test('a reload still in flight cannot overwrite data delivered by Back', async ({page}) => {
  await openStory(page, story('race'));
  const search = demo(page).getByRole('searchbox');
  await search.fill('Entry 24');
  await search.press('Enter');
  // Wait until the search has started its (slow) reload, so Back arrives while it is in flight.
  await expect.poll(() => navigations(page)).toHaveLength(1);
  await deliverLoaderData(page, {
    state: {level: null, q: '', page: 1, fail: false},
    result: {items: ['Back entry'], page: 1, pageCount: 1, total: 1}
  });
  await expect(demo(page).getByRole('listitem')).toHaveText(['Back entry']);
  // The 400 ms search answers after this; it belongs to the replaced state.
  await page.waitForTimeout(700);
  expect(await items(page)).toEqual(['Back entry']);
  await expect(search).toHaveValue('');
});

test('replacing loaderData with setLoaderData re-renders the new state (Back)', async ({page}) => {
  await openStory(page, story('default'));
  await deliverLoaderData(page, {
    state: {level: 'a', q: '', page: 1, fail: false},
    result: {items: ['Back entry'], page: 1, pageCount: 1, total: 1}
  });
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(demo(page).getByRole('listitem')).toHaveText(['Back entry']);
  await expect(demo(page).getByText('Page 1 of 1', {exact: true})).toBeVisible();
});

test('Back after a filter change restores the earlier loader state', async ({page}) => {
  await openStory(page, story('default'));
  await levelA(page).click();
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await items(page)).toEqual(['Entry 1', 'Entry 3', 'Entry 5', 'Entry 7', 'Entry 9']);

  await deliverLoaderData(page, {
    state: {level: null, q: '', page: 1, fail: false},
    result: {items: FIRST_FIVE, page: 1, pageCount: 5, total: 24}
  });
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await items(page)).toEqual(FIRST_FIVE);
  // Back re-runs the loader; it writes no history entry of its own.
  expect(await navigations(page)).toHaveLength(1);
});

test('a re-render with the same loaderData keeps the newer URL state', async ({page}) => {
  await openStory(page, story('default'));
  await levelA(page).click();
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.requestUpdate());
  await expect(levelA(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await items(page)).toEqual(['Entry 1', 'Entry 3', 'Entry 5', 'Entry 7', 'Entry 9']);
});

test('the base path is the app path in the loader data', async ({page}) => {
  await openStory(page, story('default'));
  const basePath = await page.evaluate(
    () => document.querySelector('#storybook-root').firstElementChild.basePath
  );
  expect(basePath).toBe(BASE_PATH);
});

const loads = async (page) => Number(await demo(page).getByTestId('loads').textContent());

test('A change to a key outside dataKeys writes the URL without reloading or resetting the page', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const before = await loads(page);
  await demo(page).getByRole('button', {name: 'Pick the first entry'}).click();
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/demo', query: {level: 'b', page: '2', pick: 'Entry 12'}, shallow: true, replace: true}
  ]);
  await demo(page).getByRole('button', {name: 'Next page'}).click();
  await expect(demo(page).getByText('Page 3 of 3', {exact: true})).toBeVisible();
  // The pick caused no load; the page change caused exactly one.
  expect(await loads(page)).toBe(before + 1);
});

test('A value canonicalState rejects is not written back by the next push', async ({page}) => {
  await openStory(page, story('junk-pick'));
  await levelA(page).click();
  await expect.poll(() => navigations(page)).toEqual([
    {path: '/demo', query: {level: 'a'}, shallow: true, replace: false}
  ]);
});
