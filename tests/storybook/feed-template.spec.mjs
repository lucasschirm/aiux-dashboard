import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-feed-template';
const ID = (name) => `components-templates-feed-template--${name}`;
const host = (page) => page.locator(HOST);

// Grid tracks of the cards list: 3 desktop, 2 tablet, 1 mobile.
const cardColumns = (page) =>
  host(page)
    .getByRole('list', {name: 'Ranked feed cards'})
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

// Simulates the page updating the template's data after an event (the template never changes its own data).
const setData = (page, patch) =>
  page.evaluate((next) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, ...next};
  }, patch);

test('Default shows the feed heading, recent users and six ranked cards', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Feed', level: 1})).toBeVisible();
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Why this card?'})).toHaveCount(6);
});

test('Loading keeps the feed heading and hides the ranked cards', async ({page}) => {
  await openStory(page, ID('loading'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toBeVisible();
  await expect(host(page).getByRole('list', {name: 'Ranked feed cards'})).toHaveCount(0);
});

test('Empty shows the feed heading and no ranked cards', async ({page}) => {
  await openStory(page, ID('empty'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Your feed', level: 2})).toBeVisible();
  await expect(host(page).getByRole('list', {name: 'Ranked feed cards'})).toHaveCount(0);
});

test('One ranked item reads "1 ranked item" in the feed badge', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const items = element.data.feed.items.slice(0, 1);
    element.data = {...element.data, feed: {...element.data.feed, items}};
  });
  await expect(host(page).getByRole('button', {name: 'Why this card?'})).toHaveCount(1);
  await expect(host(page).locator('[label="1 ranked item"]')).toHaveCount(1);
});

test('Error fails only the feed; recent users and the preview controls render', async ({page}) => {
  await openStory(page, ID('error'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toBeVisible();
  await expect(host(page).getByRole('combobox', {name: 'Preview as user'})).toBeVisible();
  await expect(host(page).getByRole('list', {name: 'Ranked feed cards'})).toHaveCount(0);
});

test('LongText keeps the long widget title and does not overflow at 320', async ({page}) => {
  await openStory(page, ID('long-text'), {width: 320});
  await expect(host(page).getByText(/Case CS9775757 is awaiting your information from the enterprise support team/)).toBeVisible();
  await expectNoOverflow(page);
});

test('Default does not overflow at 320', async ({page}) => {
  await openStory(page, ID('default'), {width: 320});
  await expectNoOverflow(page);
});

test('Choosing a recent user emits the preview change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-feed:preview-change');
  await host(page).getByRole('button', {name: 'View feed'}).first().click();
  expect(await events()).toEqual([{user: 'onecx_user018'}]);
});

test('Searching for a user and pressing Enter emits the preview change', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const events = await captureEvents(page, 'dbp-feed:preview-change');
  const input = host(page).getByRole('combobox', {name: 'Preview as user'});
  await input.fill('User014');
  await input.press('ArrowDown');
  await input.press('Enter');
  expect(await events()).toEqual([{user: 'onecx_user014'}]);
});

test('Once a preview starts, focus moves to the search combobox', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await host(page).getByRole('button', {name: 'View feed'}).first().click();
  await setData(page, {preview: {user: 'onecx_user018'}});
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toHaveCount(0);
  await expect(host(page).getByRole('combobox', {name: 'Preview as user'})).toBeFocused();
  await expect(host(page).getByRole('combobox', {name: 'Preview as user'})).toHaveAttribute('aria-expanded', 'false');
});

test('A preview the page sets on its own leaves focus where it is', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const tableView = host(page).getByRole('button', {name: 'Table', exact: true});
  await tableView.focus();
  await setData(page, {preview: {user: 'onecx_user018'}});
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toHaveCount(0);
  await expect(host(page).getByRole('combobox', {name: 'Preview as user'})).not.toBeFocused();
  await expect(tableView).toBeFocused();
});

test('Previewing shows the degraded intent notice', async ({page}) => {
  await openStory(page, ID('previewing'), {width: 1366});
  await expect(host(page).getByRole('alert').filter({hasText: 'Intent matching is off'})).toBeVisible();
});

test('Back to my feed emits a cleared preview and focus moves to the combobox', async ({page}) => {
  await openStory(page, ID('previewing'), {width: 1366});
  const events = await captureEvents(page, 'dbp-feed:preview-change');
  await host(page).getByRole('button', {name: 'Back to my feed'}).click();
  expect(await events()).toEqual([{user: null}]);
  await setData(page, {preview: {user: null}});
  await expect(host(page).getByRole('button', {name: 'Back to my feed'})).toHaveCount(0);
  await expect(host(page).getByRole('combobox', {name: 'Preview as user'})).toBeFocused();
  await expect(host(page).getByRole('combobox', {name: 'Preview as user'})).toHaveAttribute('aria-expanded', 'false');
});

test('Inspect pipeline opens the guide and closing it returns focus to the button', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const opener = host(page).getByRole('button', {name: 'Inspect pipeline'});
  await opener.click();
  const guide = host(page).getByRole('dialog', {name: 'How scoring works'});
  await expect(guide).toBeVisible();
  await guide.getByRole('button', {name: 'Close panel'}).click();
  await expect(guide).toBeHidden();
  await expect(opener).toBeFocused();
});

test('Table view replaces the cards and back to cards restores them', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await host(page).getByRole('button', {name: 'Table', exact: true}).click();
  await expect(host(page).getByRole('table', {name: 'Ranked feed items'})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Why this card?'})).toHaveCount(0);
  await host(page).getByRole('button', {name: 'Cards', exact: true}).click();
  await expect(host(page).getByRole('button', {name: 'Why this card?'})).toHaveCount(6);
});

test('TableView starts in table mode', async ({page}) => {
  await openStory(page, ID('table-view'), {width: 1366});
  await expect(host(page).getByRole('table', {name: 'Ranked feed items'})).toBeVisible();
});

test('Seeded view applies when data arrives after the first render', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await page.evaluate(async () => {
    const root = document.querySelector('#storybook-root');
    const previous = root.firstElementChild.data;
    root.innerHTML = '<x-2350307-dashboar-dashboard-boilerplate-feed-template></x-2350307-dashboar-dashboard-boilerplate-feed-template>';
    const element = root.firstElementChild;
    element.data = {};
    await element.updateComplete;
    element.data = {...previous, initial: {view: 'table', guideOpen: false}};
    await element.updateComplete;
  });
  await expect(host(page).getByRole('table', {name: 'Ranked feed items'})).toBeVisible();
});

test('Only one card shows its scoring detail at a time', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await host(page).getByRole('button', {name: 'Why this card?'}).first().click();
  await expect(host(page).getByRole('button', {name: 'Back', exact: true})).toHaveCount(1);
  await host(page).getByRole('button', {name: 'Why this card?'}).first().click();
  await expect(host(page).getByRole('button', {name: 'Back', exact: true})).toHaveCount(1);
  await expect(host(page).getByRole('button', {name: 'Why this card?'})).toHaveCount(5);
});

test('The header help button opens the scoring guide and closing it returns focus', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  const help = host(page).getByRole('button', {name: 'How scoring works'});
  await help.click();
  const guide = host(page).getByRole('dialog', {name: 'How scoring works'});
  await expect(guide).toBeVisible();
  await guide.getByRole('button', {name: 'Close panel'}).click();
  await expect(guide).toBeHidden();
  await expect(help).toBeFocused();
});

test('GuideOpen starts with the scoring guide open', async ({page}) => {
  await openStory(page, ID('guide-open'), {width: 1366});
  await expect(host(page).getByRole('dialog', {name: 'How scoring works'})).toBeVisible();
});

test('Desktop at 1366 lays the cards out in three columns', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  expect(await cardColumns(page)).toBe(3);
});

test('Tablet at 696 lays the cards out in two columns', async ({page}) => {
  await openStory(page, ID('default'), {width: 696});
  expect(await cardColumns(page)).toBe(2);
});

test('Mobile at 390 lays the cards out in one column', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  expect(await cardColumns(page)).toBe(1);
});

test('Mobile at 390 does not scroll horizontally', async ({page}) => {
  await openStory(page, ID('default'), {width: 390});
  await expectNoOverflow(page);
});

test('The Recent homepage users card shows its description', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toBeVisible();
  await expect(host(page).getByText('People who recently opened the portal. Pick one to preview their feed.', {exact: true})).toBeVisible();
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

test('UnknownPreview shows the user-not-found notice as a status above the recent users', async ({page}) => {
  await openStory(page, ID('unknown-preview'), {width: 1366});
  const notice = host(page).getByRole('status').filter({hasText: 'User not found'});
  await expect(notice).toContainText('No user matches onecx_user404. Showing your own feed.');
  await expect(host(page).getByRole('alert').filter({hasText: 'User not found'})).toHaveCount(0);
  await expect(host(page).getByRole('heading', {name: 'Your feed', level: 2})).toBeVisible();
  const noticeBox = await notice.boundingBox();
  const usersBox = await host(page).getByRole('heading', {name: 'Recent homepage users'}).boundingBox();
  expect(noticeBox.y + noticeBox.height).toBeLessThanOrEqual(usersBox.y);
  await expect(host(page).getByRole('button', {name: 'Why this card?'})).toHaveCount(6);
});

test('Default has no preview notice, and clearing previewNotice removes it', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await expect(host(page).getByRole('status').filter({hasText: 'User not found'})).toHaveCount(0);

  await openStory(page, ID('unknown-preview'), {width: 1366});
  await expect(host(page).getByRole('status').filter({hasText: 'User not found'})).toHaveCount(1);
  await setData(page, {previewNotice: null});
  await expect(host(page).getByRole('status').filter({hasText: 'User not found'})).toHaveCount(0);
});

test('A preview load that ends without a new preview does not move focus on a later one', async ({page}) => {
  await openStory(page, ID('default'), {width: 1366});
  await host(page).getByRole('button', {name: 'View feed'}).first().click();
  await setData(page, {preview: {user: null, pending: true}});
  await setData(page, {preview: {user: null}});
  const tableView = host(page).getByRole('button', {name: 'Table', exact: true});
  await tableView.focus();
  // The page changes the preview on its own, as Back does.
  await setData(page, {preview: {user: 'onecx_user018'}});
  await expect(host(page).getByRole('heading', {name: 'Recent homepage users'})).toHaveCount(0);
  await expect(tableView).toBeFocused();
});
