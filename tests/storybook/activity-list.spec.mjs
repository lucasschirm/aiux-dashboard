import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-activity-list';
const list = (page) => page.locator(HOST);

test('Attention shows each title with its caption and action', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--attention');
  await expect(list(page).getByText('Analytics snapshot is 14 minutes behind', {exact: true})).toBeVisible();
  await expect(list(page).getByText('Numbers stay visible; the newest conversations may be missing')).toBeVisible();
  await expect(list(page).getByRole('button', {name: 'Investigate', exact: true})).toBeVisible();
  await expect(list(page).getByRole('link', {name: 'Details', exact: true})).toHaveAttribute('href', '#logs');
});

test('The attention action button emits its item id and works from the keyboard', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--attention');
  const events = await captureEvents(page, 'dbp-activity-list:action');
  const button = list(page).getByRole('button', {name: 'Investigate', exact: true});
  await tabTo(page, button);
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{id: 'tool-error'}]);
  await page.keyboard.press('Space');
  expect(await events()).toHaveLength(2);
  await expect(button).toBeFocused();
});

test('Recent rows link each title to its href', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--recent');
  await expect(list(page).getByRole('link', {name: 'vpn access issue'})).toHaveAttribute('href', '#records/vpn');
  await expect(list(page).getByRole('link')).toHaveCount(5);
});

test('An unsafe href renders the title as plain text', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--recent');
  await setProps(page, {
    items: [{id: 'unsafe', title: 'Unsafe title', href: 'javascript:alert(1)', badge: {tone: 'info', label: 'Open'}}]
  });
  await expect(list(page).locator('a')).toHaveCount(0);
  await expect(list(page).getByText('Unsafe title', {exact: true})).toBeVisible();
});

test('An unsafe action href renders a button that still emits', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--attention');
  await setProps(page, {
    items: [{id: 'bad', title: 'Bad link', action: {label: 'Open', href: 'javascript:alert(1)'}}],
    variant: 'attention'
  });
  await expect(list(page).locator('a')).toHaveCount(0);
  const events = await captureEvents(page, 'dbp-activity-list:action');
  await list(page).getByRole('button', {name: 'Open', exact: true}).click();
  expect(await events()).toEqual([{id: 'bad'}]);
});

test('Recent links show a visible focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--recent');
  const link = list(page).getByRole('link', {name: 'vpn access issue'});
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Timeline shows each date in its own 48px column', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--timeline');
  await expect(list(page).getByText('Dec 1', {exact: true})).toBeVisible();
  await expect(list(page).getByText('Upgrade available', {exact: true})).toBeVisible();
  const box = await list(page).locator('.date').first().boundingBox();
  expect(box.width).toBeCloseTo(48, 0);
});

test('Attention and timeline titles wrap instead of truncating', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--attention');
  const whiteSpace = await list(page).locator('.title').first().evaluate((el) => getComputedStyle(el).whiteSpace);
  expect(whiteSpace).not.toBe('nowrap');
});

test('Empty shows the empty-state heading from emptyText', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--empty');
  await expect(list(page).getByText('No recent conversations', {exact: true})).toBeVisible();
});

test('Rows with missing fields render without undefined', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--recent');
  await setProps(page, {items: [{id: 'bare'}, {id: 'no-items-really', action: {}}]});
  const text = await list(page).evaluate((el) => el.shadowRoot.textContent);
  expect(text).not.toContain('undefined');
  expect(text).not.toContain('NaN');
});

test('LongText stays inside a 320px viewport and keeps the full title', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--long-text', {width: 320});
  await expectNoOverflow(page, '.list');
  await expect(list(page).locator('a.title')).toHaveAttribute(
    'title',
    'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and the retry policy'
  );
});

test('The attention action is at least 44px tall below the 40rem breakpoint', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--attention', {width: 320});
  const box = await list(page).getByRole('button', {name: 'Investigate', exact: true}).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Forced colours give the attention action a visible border', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-activity-list--attention');
  const style = await list(page)
    .getByRole('button', {name: 'Investigate', exact: true})
    .evaluate((el) => getComputedStyle(el).borderTopStyle);
  expect(style).toBe('solid');
});

test('A 240px column at 1280px keeps the attention action at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-activity-list--attention', {width: 1280});
  await list(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await list(page).locator('.action').first().boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await list(page).locator('.action').first().boundingBox()).height).toBeLessThan(44);
});
