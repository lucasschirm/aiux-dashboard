import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow} from './support/components.mjs';
import {navigations, templateData} from './support/pages.mjs';

const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-feed-template';
const story = (name) => `pages-feed--${name}`;
const feed = (page) => page.locator(TEMPLATE);
const cards = (page) => feed(page).getByRole('button', {name: 'Why this card?'});
const backToMyFeed = (page) => feed(page).getByRole('button', {name: 'Back to my feed'});
const search = (page) => feed(page).getByRole('combobox', {name: 'Preview as user'});
const ownFeedHeading = (page) => feed(page).getByRole('heading', {name: 'Your feed', level: 2});
const recentHeading = (page) => feed(page).getByRole('heading', {name: 'Recent homepage users'});
const intentAlert = (page) => feed(page).getByRole('alert').filter({hasText: 'Intent matching is off'});
const unknownNotice = (page) => feed(page).getByRole('status').filter({hasText: 'User not found'});
const previewBadge = (page) => feed(page).getByText('Preview mode — changes not recorded', {exact: true});
const previewHeading = (page, name) => feed(page).getByRole('heading', {name: `Feed for ${name}`});
const viewFeed = (page) => feed(page).getByRole('button', {name: 'View feed'});

// The navigation the page records for a preview change or Back to my feed.
const pushed = (query) => ({path: '/feed', query, shallow: true, replace: false});

test('Default sets the document title and shows the own feed with six ranked cards', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Feed');
  await expect(feed(page).getByRole('heading', {name: 'Feed', level: 1})).toBeVisible();
  await expect(ownFeedHeading(page)).toBeVisible();
  await expect(recentHeading(page)).toBeVisible();
  await expect(cards(page)).toHaveCount(6);
  expect(await navigations(page)).toEqual([]);
});

test('DeepLinked restores the previewed user on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(previewHeading(page, 'OneCX User018')).toBeVisible();
  await expect(backToMyFeed(page)).toBeVisible();
  await expect(previewBadge(page)).toBeVisible();
  await expect(intentAlert(page)).toBeVisible();
  await expect(recentHeading(page)).toHaveCount(0);
  await expect(cards(page)).toHaveCount(6);
});

test('InvalidUrl falls back to the own feed with a notice, without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  await expect(ownFeedHeading(page)).toBeVisible();
  await expect(backToMyFeed(page)).toHaveCount(0);
  await expect(intentAlert(page)).toHaveCount(0);
  await expect(unknownNotice(page)).toContainText('User not found');
  await expect(unknownNotice(page)).toContainText('No user matches nobody_here. Showing your own feed.');
  const invalid = await templateData(page, TEMPLATE);
  expect(invalid.previewNotice).toEqual({
    title: 'User not found',
    message: 'No user matches nobody_here. Showing your own feed.'
  });
  expect(await navigations(page)).toEqual([]);

  // Apart from the notice, the fallback is the same data as the default feed.
  await openStory(page, story('default'));
  expect(await templateData(page, TEMPLATE)).toEqual({...invalid, previewNotice: null});
});

test('Empty shows the empty state, and Back to my feed restores the cards with the param cleared', async ({page}) => {
  await openStory(page, story('empty'));
  await expect(previewHeading(page, 'OneCX User030')).toBeVisible();
  await expect(feed(page).getByText('Nothing to rank yet', {exact: true})).toBeVisible();
  await expect(cards(page)).toHaveCount(0);

  await backToMyFeed(page).click();
  expect(await navigations(page)).toEqual([pushed({})]);
  await expect(ownFeedHeading(page)).toBeVisible();
  await expect(cards(page)).toHaveCount(6);
});

test('Back to my feed clears the user param and moves focus to the search box', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await backToMyFeed(page).click();
  expect(await navigations(page)).toEqual([pushed({})]);
  await expect(backToMyFeed(page)).toHaveCount(0);
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveAttribute('aria-expanded', 'false');
});

test('choosing a recent user records the user param and shows the preview banner', async ({page}) => {
  await openStory(page, story('default'));
  const {recentUsers} = await templateData(page, TEMPLATE);
  const first = recentUsers.items[0];
  await viewFeed(page).first().click();
  expect(await navigations(page)).toEqual([pushed({user: first.value})]);
  await expect(previewHeading(page, first.name)).toBeVisible();
  await expect(previewBadge(page)).toBeVisible();
  await expect(intentAlert(page)).toBeVisible();
  await expect(recentHeading(page)).toHaveCount(0);
});

test('after a preview arrives, focus lands on the search combobox', async ({page}) => {
  await openStory(page, story('default'));
  await viewFeed(page).first().click();
  await expect(recentHeading(page)).toHaveCount(0);
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveAttribute('aria-expanded', 'false');
});

test('after a preview starts from a user tile, typing another name lists only matching users', async ({page}) => {
  await openStory(page, story('default'));
  await viewFeed(page).first().click();
  await expect(search(page)).toBeFocused();
  // The label arrives after focus does, and is then selected so the first key replaces it.
  await expect.poll(() => search(page).evaluate((el) => el.value.length > 0 && el.selectionEnd - el.selectionStart === el.value.length)).toBe(true);
  await page.keyboard.type('User014');
  const options = feed(page).getByRole('listbox').getByRole('option');
  await expect(options).toHaveCount(1);
  await expect(options).toContainText('OneCX User014');
});

test('after a preview starts from a user tile, clicking the box opens the full list', async ({page}) => {
  await openStory(page, story('default'));
  const {directory} = await templateData(page, TEMPLATE);
  await viewFeed(page).first().click();
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveAttribute('aria-expanded', 'false');
  await search(page).click();
  await expect(feed(page).getByRole('listbox').getByRole('option')).toHaveCount(directory.length);
});

test('pressing Enter on a recent user records one preview change', async ({page}) => {
  await openStory(page, story('default'));
  const {recentUsers} = await templateData(page, TEMPLATE);
  await viewFeed(page).first().focus();
  await page.keyboard.press('Enter');
  expect(await navigations(page)).toEqual([pushed({user: recentUsers.items[0].value})]);
  await expect(search(page)).toBeFocused();
});

test('searching for a user and pressing Enter records the chosen user', async ({page}) => {
  await openStory(page, story('default'));
  await search(page).fill('User014');
  await search(page).press('ArrowDown');
  await search(page).press('Enter');
  expect(await navigations(page)).toEqual([pushed({user: 'onecx_user014'})]);
  await expect(previewHeading(page, 'OneCX User014')).toBeVisible();
});

test('the own feed is unchanged after a preview and Back', async ({page}) => {
  await openStory(page, story('default'));
  const own = await templateData(page, TEMPLATE);
  await viewFeed(page).first().click();
  await expect(previewBadge(page)).toBeVisible();
  await backToMyFeed(page).click();
  await expect(ownFeedHeading(page)).toBeVisible();
  expect(await templateData(page, TEMPLATE)).toEqual(own);
});

test('Default does not overflow at 320', async ({page}) => {
  await openStory(page, story('default'), {width: 320});
  await expectNoOverflow(page);
});

test('DeepLinked does not overflow at 320', async ({page}) => {
  await openStory(page, story('deep-linked'), {width: 320});
  await expectNoOverflow(page);
});

// Holds every later load until the spec settles it, in place of the mock service.
const holdLoads = (page) =>
  page.evaluate(() => {
    const Page = document.querySelector('#storybook-root').firstElementChild.constructor;
    window.__load ??= Page.loadResult;
    Page.loadResult = (...args) =>
      new Promise((resolve, reject) => {
        window.__passLoad = () => window.__load.apply(Page, args).then(resolve, reject);
        window.__failLoad = () => reject(new Error('load failed'));
      });
  });
const failLoad = (page) => page.evaluate(() => window.__failLoad());
const restoreLoads = (page) =>
  page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.constructor.loadResult = window.__load;
  });
const captureChanges = (page) => captureEvents(page, 'dbp-feed:preview-change');
const pickUser = async (page, name) => {
  await search(page).fill(name);
  await expect(feed(page).getByRole('listbox').getByRole('option')).toHaveCount(1);
  await page.keyboard.press('Enter');
};
// The box's label is selected while it has focus with the list closed.
const selected = (page) => search(page).evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd));

const retry = (page) => feed(page).getByRole('button', {name: 'Retry'});
const loadErrors = (page) => feed(page).getByText('Could not load this data');
// Delivers what the route loader returns when the first load of `user` fails.
const failFirstLoad = (page, user) =>
  page.evaluate((requested) => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      state: {user: requested},
      result: null,
      error: true,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/feed'
    });
  }, user);
// Starts on `name`, picks User014 and lets that load fail; later loads succeed again.
async function failPreview(page, name) {
  await openStory(page, story(name));
  await holdLoads(page);
  await pickUser(page, 'User014');
  await failLoad(page);
  await restoreLoads(page);
  await expect(loadErrors(page).first()).toBeVisible();
}
async function expectShows(page, name) {
  await expect(previewHeading(page, name)).toBeVisible();
  await expect(search(page)).toHaveValue(name);
  await expect(loadErrors(page)).toHaveCount(0);
}

// After the failed or superseded load, picking User014 again emits once and loads it.
async function expectPickLoads(page, changes) {
  await restoreLoads(page);
  const before = (await changes()).length;
  await pickUser(page, 'User014');
  expect((await changes()).slice(before)).toEqual([{user: 'onecx_user014'}]);
  await expect(previewHeading(page, 'OneCX User014')).toBeVisible();
  await expect(search(page)).toHaveValue('OneCX User014');
}

test('A failed preview load empties the box, and the pick can be repeated', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const changes = await captureChanges(page);
  await holdLoads(page);
  await pickUser(page, 'User014');
  // Still pending: the box keeps the pick, also through an unrelated render of the template.
  await feed(page).getByRole('button', {name: 'Table', exact: true}).click();
  await expect(search(page)).toHaveValue('OneCX User014');
  await search(page).focus();
  await failLoad(page);
  await expect(search(page)).toHaveValue('');
  await expect(search(page)).toHaveAttribute('aria-expanded', 'false');
  await expectPickLoads(page, changes);
});

test('A preview load superseded by Back puts the previewed user back in the box', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    window.__first = {state: element.state, result: element.result};
  });
  const changes = await captureChanges(page);
  await holdLoads(page);
  await pickUser(page, 'User014');
  await expect(search(page)).toHaveValue('OneCX User014');
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      ...window.__first,
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/feed'
    });
  });
  await expect(search(page)).toHaveValue('OneCX User018');
  await expect.poll(() => selected(page)).toBe('OneCX User018');
  // The user really previewed still emits nothing.
  await pickUser(page, 'User018');
  expect(await changes()).toHaveLength(1);
  await expectPickLoads(page, changes);
});

test('A failed preview load from the own feed empties the box, and the pick can be repeated', async ({page}) => {
  await openStory(page, story('default'));
  const changes = await captureChanges(page);
  await holdLoads(page);
  await pickUser(page, 'User014');
  await expect(search(page)).toHaveValue('OneCX User014');
  await failLoad(page);
  await expect(search(page)).toHaveValue('');
  await expect(ownFeedHeading(page)).toBeVisible();
  await expectPickLoads(page, changes);
});

test('A failed preview load leaves the text the user is typing', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await holdLoads(page);
  await pickUser(page, 'User014');
  await page.keyboard.type('User0');
  await failLoad(page);
  await expect(feed(page).getByRole('button', {name: 'Retry'}).first()).toBeVisible();
  await expect(search(page)).toHaveValue('User0');
  await search(page).blur();
  await expect(search(page)).toHaveValue('');
});

test('After a failed preview load the previously previewed user can be picked again', async ({page}) => {
  await failPreview(page, 'deep-linked');
  const changes = await captureChanges(page);
  await pickUser(page, 'User018');
  expect(await changes()).toEqual([{user: 'onecx_user018'}]);
  await expectShows(page, 'OneCX User018');
});

for (const [from, name] of [
  ['a preview', 'deep-linked'],
  ['the own feed', 'default']
]) {
  test(`Retry after a failed preview load from ${from} loads the user in the URL and keeps focus`, async ({page}) => {
    await failPreview(page, name);
    await retry(page).focus();
    await page.keyboard.press('Enter');
    await expectShows(page, 'OneCX User014');
    await expect(search(page)).toBeFocused();
  });
}

test('A Retry that fails again keeps its button focused, and the next one works', async ({page}) => {
  await failPreview(page, 'deep-linked');
  await holdLoads(page);
  await retry(page).focus();
  await page.keyboard.press('Enter');
  await expect(retry(page)).toBeFocused();
  await failLoad(page);
  await expect(retry(page)).toBeFocused();
  await expect(search(page)).toHaveValue('');
  await restoreLoads(page);
  await page.keyboard.press('Enter');
  await expectShows(page, 'OneCX User014');
  await expect(search(page)).toBeFocused();
});

test('A Retry does not take focus that moved elsewhere while it loaded', async ({page}) => {
  await failPreview(page, 'deep-linked');
  await holdLoads(page);
  await retry(page).click();
  const tableView = feed(page).getByRole('button', {name: 'Table', exact: true});
  await tableView.focus();
  await page.evaluate(() => window.__passLoad());
  await expectShows(page, 'OneCX User014');
  await expect(tableView).toBeFocused();
});

test('A failed first load of a preview recovers by picking the user in the URL', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await failFirstLoad(page, 'onecx_user018');
  await expect(loadErrors(page)).toBeVisible();
  await expect(search(page)).toHaveValue('');
  const changes = await captureChanges(page);
  await pickUser(page, 'user018');
  expect(await changes()).toEqual([{user: 'onecx_user018'}]);
  await expectShows(page, 'OneCX User018');
});

test('A failed first load of a preview recovers with Retry', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await failFirstLoad(page, 'onecx_user018');
  await retry(page).focus();
  await page.keyboard.press('Enter');
  await expectShows(page, 'OneCX User018');
  await expect(search(page)).toBeFocused();
});

test('A failed first load of the own feed recovers from either Retry', async ({page}) => {
  await openStory(page, story('default'));
  for (const card of [0, 1]) {
    await failFirstLoad(page, '');
    await expect(retry(page)).toHaveCount(2);
    await retry(page).nth(card).focus();
    await page.keyboard.press('Enter');
    await expect(loadErrors(page)).toHaveCount(0);
    await expect(ownFeedHeading(page)).toBeVisible();
    await expect(search(page)).toBeFocused();
  }
});
