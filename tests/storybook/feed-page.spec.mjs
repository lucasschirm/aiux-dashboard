import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow} from './support/components.mjs';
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
