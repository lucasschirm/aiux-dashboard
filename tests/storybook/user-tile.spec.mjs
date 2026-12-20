import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-user-tile';
const tile = (page) => page.locator(HOST);

test('The action button has an accessible name that starts with its visible label', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default');
  await expect(tile(page).getByRole('button', {name: 'View feed for OneCX User018', exact: true})).toBeVisible();
  await expect(tile(page).getByText('OneCX User018', {exact: true})).toBeVisible();
  await expect(tile(page).getByText('onecx_user018@example.com', {exact: true})).toBeVisible();
});

test('The last seen time is formatted and labelled', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default');
  await expect(tile(page).getByText(/Last seen Dec 18, 6:40/)).toBeVisible();
});

test('Clicking the action emits the tile value', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default');
  const events = await captureEvents(page, 'dbp-user-tile:select');
  await tile(page).getByRole('button', {name: 'View feed for OneCX User018', exact: true}).click();
  expect(await events()).toEqual([{value: 'onecx_user018'}]);
});

test('The action works from the keyboard and shows a focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default');
  const events = await captureEvents(page, 'dbp-user-tile:select');
  const button = tile(page).getByRole('button', {name: 'View feed for OneCX User018', exact: true});
  await tabTo(page, button);
  expect(await button.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{value: 'onecx_user018'}]);
});

test('The tile is a bordered box', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default');
  const border = await tile(page).locator('.tile').evaluate((el) => getComputedStyle(el).borderTopWidth);
  expect(border).toBe('1px');
});

test('Missing values render dashes and no undefined', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--empty');
  await expect(tile(page).getByText('Last seen —', {exact: true})).toBeVisible();
  await expect(tile(page).getByText('—', {exact: true}).first()).toBeVisible();
  const text = await tile(page).evaluate((el) => el.shadowRoot.textContent);
  expect(text).not.toContain('undefined');
});

test('Custom actionLabel replaces View feed and stays at the start of the accessible name', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default');
  await setProps(page, {actionLabel: 'Open feed'});
  await expect(tile(page).getByRole('button', {name: 'Open feed: OneCX User018', exact: true})).toBeVisible();
});

test('Without a name the action is named by its label alone', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--empty');
  await expect(tile(page).getByRole('button', {name: 'View feed', exact: true})).toBeVisible();
});

test('Forced colours keep the tile border visible', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-user-tile--default');
  const border = await tile(page).locator('.tile').evaluate((el) => ({
    width: getComputedStyle(el).borderTopWidth,
    style: getComputedStyle(el).borderTopStyle
  }));
  expect(border).toEqual({width: '1px', style: 'solid'});
});

test('LongText stays inside 320px, keeps the full email in title and has a 44px action', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--long-text', {width: 320});
  await expectNoOverflow(page, '.tile');
  await expect(tile(page).locator('.email')).toHaveAttribute(
    'title',
    'onecx_user_with_a_very_long_handle_for_testing@subdomain.example.com'
  );
  const box = await tile(page).getByRole('button', {name: 'Open the feed for this person', exact: false}).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('A 240px column at 1280px keeps the action at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-user-tile--default', {width: 1280});
  await tile(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await tile(page).locator('.action').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await tile(page).locator('.action').boundingBox()).height).toBeLessThan(44);
});
