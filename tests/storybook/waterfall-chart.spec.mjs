import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-waterfall-chart';
const chart = (page) => page.locator(HOST);
const bar = (page, id) => chart(page).locator(`button[data-id="${id}"] .bar`);

test('A bar sits at its recorded start and is sized by its duration', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  const style = await bar(page, 'gsdr').evaluate((el) => ({left: el.style.left, width: el.style.width}));
  // Start 3610 ms and duration 5000 ms over a 64200 ms span.
  expect(parseFloat(style.left)).toBeCloseTo((3610 / 64200) * 100, 3);
  expect(parseFloat(style.width)).toBeCloseTo((5000 / 64200) * 100, 3);
});

test('A failed bar uses the critical tone and its row says · failed', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  await expect(chart(page).locator('button[data-id="gsdr"] .label-text')).toHaveText('GSDR AI search tool · failed');
  const style = await bar(page, 'gsdr').getAttribute('style');
  expect(style).toContain('dbp-status-critical');
  const tool = await bar(page, 't3').getAttribute('style');
  expect(tool).toContain('series-4');
});

test('The untimed caption counts the nodes that are not charted', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  await expect(chart(page).getByText('1 node(s) have no recorded interval and are not charted.', {exact: true})).toBeVisible();
});

test('Each row carries its start and duration as text for screen readers', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  await expect(chart(page).locator('button[data-id="gsdr"]').getByText(/^Starts at \+.+, lasts .+$/)).toHaveCount(1);
});

test('Sub-second axis steps keep decimals and never repeat a label', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  // A 2 s span with four intervals steps by 0.5 s: 0, 0.5, 1, 1.5 and 2 s.
  await setProps(page, {span: 2000});
  await expect(chart(page).getByText('0.5 s', {exact: true})).toBeVisible();
  await expect(chart(page).getByText('1.5 s', {exact: true})).toBeVisible();
  const labels = await chart(page).locator('.axis-labels span').allTextContents();
  expect(new Set(labels).size).toBe(labels.length);
});

test('A row takes focus with Tab, and Enter and Space each emit select once', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  const events = await captureEvents(page, 'dbp-waterfall-chart:select');
  const plan = chart(page).locator('button[data-id="plan"]');
  await tabTo(page, plan);
  const outline = await plan.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect.poll(events).toEqual([{id: 'plan'}]);
  await page.keyboard.press('Space');
  await expect.poll(events).toEqual([{id: 'plan'}, {id: 'plan'}]);
});

test('Selected and untouched rows differ in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-waterfall-chart--selected');
  const pressed = await chart(page).locator('button[data-id="gsdr"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  const plain = await chart(page).locator('button[data-id="plan"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pressed).not.toBe(plain);
});

test('The axis shows seconds from 0 to the span', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  await expect(chart(page).getByText('0 s', {exact: true})).toBeVisible();
  await expect(chart(page).getByText('64 s', {exact: true})).toBeVisible();
});

test('EdgeValues: zero span and untimed nodes give finite bars and a count', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--edge-values');
  const styles = await chart(page).locator('.bar').evaluateAll((els) => els.map((el) => el.getAttribute('style')));
  expect(styles).toHaveLength(1);
  for (const style of styles) expect(style).not.toMatch(/NaN|Infinity/);
  await expect(chart(page).getByText('1 node(s) have no recorded interval and are not charted.', {exact: true})).toBeVisible();
});

test('Empty shows the no-timed text and no rows', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--empty');
  await expect(chart(page).getByText('No timed executions', {exact: true})).toBeVisible();
  await expect(chart(page).locator('.bar')).toHaveCount(0);
});

test('Clicking a row emits select with its id', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  const events = await captureEvents(page, 'dbp-waterfall-chart:select');
  await chart(page).locator('button[data-id="t3"]').click();
  await expect.poll(events).toEqual([{id: 't3'}]);
});

test('The selected row is pressed', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--selected');
  await expect(chart(page).locator('button[data-id="gsdr"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Rows are at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default', {width: 320});
  const height = await chart(page).locator('button[data-id="plan"]').evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(44);
});

test('A narrow host at 1280px keeps rows under 44px: targets follow the viewport, not the component width', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--default');
  await chart(page).evaluate((el) => {
    el.style.width = '240px';
  });
  const height = await chart(page).locator('button[data-id="plan"]').evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeLessThan(44);
});

test('Long text fits a 320px container without horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-waterfall-chart--long-text', {width: 320});
  await expectNoOverflow(page);
});
