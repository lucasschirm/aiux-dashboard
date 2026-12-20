import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-record-summary';
const summary = (page) => page.locator(HOST);
const COPY_NAME = 'Copy conversation sys_id: 98354e68…dc1d';

test('Default shows the title as the only h1 with its meta and chips', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--default');
  await expect(summary(page).getByRole('heading', {level: 1, name: 'vpn access issue'})).toBeVisible();
  await expect(summary(page).getByText('onecx_user018@example.com · Dec 18, 2026, 6:40 AM – 6:41 AM')).toBeVisible();
  await expect(summary(page).getByText('State: open', {exact: true})).toBeVisible();
});

test('The copy button names the copied value', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--default');
  await expect(summary(page).getByRole('button', {name: COPY_NAME, exact: true})).toBeVisible();
});

test('Clicking copy writes the value to the clipboard and announces Copied', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openStory(page, 'components-organisms-record-summary--default');
  await summary(page).getByRole('button', {name: COPY_NAME}).click();
  await expect(summary(page).getByRole('status')).toHaveText('Copied conversation sys_id');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('98354e68fbdd5750959ffda8beefdc1d');
});

test('Enter on the copy button copies and announces', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openStory(page, 'components-organisms-record-summary--default');
  const copy = summary(page).getByRole('button', {name: COPY_NAME});
  await tabTo(page, copy);
  await page.keyboard.press('Enter');
  await expect(summary(page).getByRole('status')).toHaveText('Copied conversation sys_id');
});

test('A failed clipboard write announces Copy failed', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--default');
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
  });
  await summary(page).getByRole('button', {name: COPY_NAME}).click();
  await expect(summary(page).getByRole('status')).toHaveText('Copy failed');
});

test('The copy button is a 44px target below 40rem', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--default', {width: 320});
  const copy = summary(page).getByRole('button', {name: COPY_NAME});
  expect((await copy.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('The stats strip shows every label and value', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--default');
  await expect(summary(page).getByText('Tool executions', {exact: true})).toBeVisible();
  await expect(summary(page).getByText('4 · 1 error', {exact: true})).toBeVisible();
  await expect(summary(page).getByText('1m 04s', {exact: true})).toBeVisible();
});

test('Empty uses the Untitled record fallback and shows no copy button', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--empty');
  await expect(summary(page).getByRole('heading', {level: 1, name: 'Untitled record'})).toBeVisible();
  await expect(summary(page).getByRole('button')).toHaveCount(0);
});

test('EdgeValues shows dashes for missing values and formats large counts', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--edge-values');
  await expect(summary(page).getByText('—', {exact: true})).toBeVisible();
  await expect(summary(page).getByText('1,234,567', {exact: true})).toBeVisible();
  await expect(summary(page).getByText('-3', {exact: true})).toBeVisible();
});

test('LongText stays inside 320px and the copy button keeps the ID visible', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(summary(page).getByRole('button').first()).toContainText('98354e68');
});

test('Default reflows at 320px without horizontal scroll', async ({page}) => {
  await openStory(page, 'components-organisms-record-summary--default', {width: 320});
  await expectNoOverflow(page);
});

test('The copy button shows the shortened ID and a focus ring after Tab; Space copies', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openStory(page, 'components-organisms-record-summary--default');
  const copy = summary(page).getByRole('button', {name: COPY_NAME});
  await expect(copy).toContainText('98354e68…dc1d');
  await tabTo(page, copy);
  expect(await copy.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press(' ');
  await expect(summary(page).getByRole('status')).toHaveText('Copied conversation sys_id');
});

test('The Copied announcement clears after about three seconds', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openStory(page, 'components-organisms-record-summary--default');
  await summary(page).getByRole('button', {name: COPY_NAME}).click();
  await expect(summary(page).getByRole('status')).toHaveText('Copied conversation sys_id');
  await expect(summary(page).getByRole('status')).toHaveText('', {timeout: 6000});
});
