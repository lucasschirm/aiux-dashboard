import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-record-list';
const list = (page) => page.locator(HOST);

test('Default rows are full-row buttons that emit their id on click', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  const events = await captureEvents(page, 'dbp-record-list:select');
  await list(page).getByRole('button', {name: 'Show me list of cases', exact: true}).click();
  expect(await events()).toEqual([{id: 'cases'}]);
});

test('Selecting a row works from the keyboard and shows a focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  const events = await captureEvents(page, 'dbp-record-list:select');
  const row = list(page).getByRole('button', {name: 'Show me list of cases', exact: true});
  await tabTo(page, row);
  expect(await row.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{id: 'cases'}]);
});

test('A row with a safe href is a link, and an unsafe href is not', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  await setProps(page, {items: [{id: 'vpn', title: 'vpn access issue', href: '#records/vpn', lines: ['Open']}]});
  await expect(list(page).getByRole('link', {name: 'vpn access issue'})).toHaveAttribute('href', '#records/vpn');
  await setProps(page, {items: [{id: 'bad', title: 'vpn access issue', href: 'javascript:alert(1)'}]});
  await expect(list(page).locator('a')).toHaveCount(0);
  await expect(list(page).getByRole('button', {name: 'vpn access issue', exact: true})).toBeVisible();
});

test('Highlighted marks only the first match in a title', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--highlighted');
  const titleMarks = list(page).locator('.title mark');
  await expect(titleMarks).toHaveCount(1);
  await expect(titleMarks).toHaveText('timeout');
  await expect(list(page).locator('.title')).toHaveText('Task timeout after timeout in the GSDR search tool');
});

test('WithDots shows a status dot per tone', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-dots');
  await expect(list(page).locator('.aiux-status-info')).toHaveCount(2);
  await expect(list(page).locator('.aiux-status-success')).toHaveCount(1);
  await expect(list(page).locator('.aiux-status-error')).toHaveCount(1);
});

test('WithBadges shows each status badge text', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-badges');
  await expect(list(page).getByText('Resolved', {exact: true}).first()).toBeVisible();
  await expect(list(page).getByText('Failed', {exact: true})).toBeVisible();
});

test('WithStats shows stat values and a trend line per row', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-stats');
  await expect(list(page).getByText('1,822', {exact: true})).toBeVisible();
  await expect(list(page).getByText('Dismiss', {exact: true}).first()).toBeVisible();
  await expect(list(page).locator('.spark svg')).toHaveCount(2);
});

test('Degenerate trends draw finite geometry', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-stats');
  await setProps(page, {items: [{id: 'flat', title: 'Flat', trend: [5, 5, 5]}, {id: 'one', title: 'One', trend: [3]}, {id: 'none', title: 'None', trend: []}]});
  await expectFiniteSvg(page);
});

test('Highlighted also marks the first match in a line', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--highlighted');
  const lineMarks = list(page).locator('.line mark');
  await expect(lineMarks).toHaveCount(1);
  await expect(lineMarks).toHaveText('Timeout');
});

test('A link row emits select as well as navigating', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  await setProps(page, {items: [{id: 'vpn', title: 'vpn access issue', href: '#records/vpn', lines: ['Open']}]});
  const events = await captureEvents(page, 'dbp-record-list:select');
  await list(page).getByRole('link', {name: 'vpn access issue', exact: true}).click();
  expect(await events()).toEqual([{id: 'vpn'}]);
});

test('trailing none renders no chevron and no action', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  await setProps(page, {trailing: 'none', items: [{id: 'plain', title: 'Row without time'}]});
  await expect(list(page).getByRole('button', {name: 'Row without time', exact: true})).toBeVisible();
  await expect(list(page).locator('.chevron')).toHaveCount(0);
  await expect(list(page).locator('.side')).toHaveCount(0);
});

test('A leading badge slot keeps titles aligned at 1280px when a row has no badge', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-badges', {width: 1280});
  await setProps(page, {
    items: [
      {id: 'with', title: 'With badge', badge: {tone: 'info', label: 'Open'}},
      {id: 'without', title: 'No badge'}
    ]
  });
  const withBadge = await list(page).getByRole('button', {name: 'With badge', exact: true}).boundingBox();
  const withoutBadge = await list(page).getByRole('button', {name: 'No badge', exact: true}).boundingBox();
  expect(withoutBadge.x).toBeCloseTo(withBadge.x, 0);
});

test('RTL flips the trailing chevron', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  const chevron = list(page).locator('.chevron').first();
  expect(await chevron.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
  expect(await chevron.evaluate((el) => getComputedStyle(el).transform)).toContain('-1');
  await page.evaluate(() => document.documentElement.removeAttribute('dir'));
});

test('WithAction emits the action id from its labelled button', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-action');
  const events = await captureEvents(page, 'dbp-record-list:action');
  const action = list(page).getByRole('button', {name: 'Edit: vpn access issue', exact: true});
  await tabTo(page, action);
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{id: 'vpn'}]);
});

test('Empty shows the default empty heading', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--empty');
  await expect(list(page).getByText('Nothing to show yet', {exact: true})).toBeVisible();
});

test('Missing items render an empty state without undefined', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default');
  await setProps(page, {items: null});
  await expect(list(page).getByText('Nothing to show yet', {exact: true})).toBeVisible();
  await setProps(page, {items: [{id: 'bare'}]});
  const text = await list(page).evaluate((el) => el.shadowRoot.textContent);
  expect(text).not.toContain('undefined');
});

test('LongText wraps inside 320px, clamps the title to two lines and keeps the full title', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--long-text', {width: 320});
  await expectNoOverflow(page, '.list');
  const title = list(page).locator('.title');
  await expect(title).toHaveAttribute(
    'title',
    'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and every retry the agent made'
  );
  const clamp = await list(page).locator('.clamp').evaluate((el) => getComputedStyle(el).getPropertyValue('-webkit-line-clamp'));
  expect(clamp).toBe('2');
});

test('Each row is at least 44px tall below the 40rem breakpoint', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--default', {width: 320});
  const box = await list(page).locator('li').first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('The row action is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-action', {width: 320});
  const box = await list(page).locator('.action').first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Forced colours give the action button a visible border', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-record-list--with-action');
  const style = await list(page)
    .getByRole('button', {name: 'Edit: vpn access issue', exact: true})
    .evaluate((el) => getComputedStyle(el).borderTopStyle);
  expect(style).toBe('solid');
});

test('A 240px column at 1280px keeps the action at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-record-list--with-action', {width: 1280});
  await list(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await list(page).locator('.action').first().boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await list(page).locator('.action').first().boundingBox()).height).toBeLessThan(44);
});
