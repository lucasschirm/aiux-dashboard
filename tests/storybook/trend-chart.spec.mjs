import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-trend-chart';
const trend = (page) => page.locator(HOST);
const plot = (page) => trend(page).getByRole('group', {name: 'Agent runs per day'});
const readout = (page) => trend(page).getByRole('status');

test('Empty shows the no-data text and draws no line', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--empty');
  await expect(trend(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(trend(page).locator('.line')).toHaveCount(0);
});

test('EdgeValues: huge, zero and negative values give finite geometry and readable ticks', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--edge-values');
  await expectFiniteSvg(page);
  await expect(trend(page).locator('.tick', {hasText: '1,000,000'})).toBeVisible();
});

test('A single point draws without NaN', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await setProps(page, {dates: ['2026-12-01'], series: [{label: 'Agent runs', values: [42], tone: 'series-1', area: true}]});
  await expectFiniteSvg(page);
  await expect(trend(page).locator('.line')).toHaveCount(1);
});

test('All-zero values give finite geometry', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await setProps(page, {series: [{label: 'Agent runs', values: new Array(28).fill(0), tone: 'series-1'}]});
  await expectFiniteSvg(page);
});

test('Keyboard: focusing the plot and pressing ArrowRight three times reads the fourth date', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await tabTo(page, plot(page));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(readout(page)).toContainText('Nov 24, 2026');
  await expect(readout(page)).toContainText('Agent runs: 87');
});

test('Keyboard: End jumps to the last date and Home to the first', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await tabTo(page, plot(page));
  await page.keyboard.press('End');
  await expect(readout(page)).toContainText('Dec 18, 2026');
  await page.keyboard.press('Home');
  await expect(readout(page)).toContainText('Nov 21, 2026');
});

test('Hover shows a tooltip with the date and every series value', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--with-strip');
  const box = await plot(page).boundingBox();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  const tip = trend(page).locator('.tip');
  await expect(tip).toBeVisible();
  // 20% across 28 dates is index 5: Nov 26, 45 runs and 1 failure.
  await expect(tip).toContainText('Nov 26, 2026');
  await expect(tip).toContainText('45');
  await expect(tip).toContainText('Failures');
});

test('The tooltip flips to the left of the crosshair past 60%', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  const box = await plot(page).boundingBox();
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
  const transform = await trend(page).locator('.tip').evaluate((el) => el.style.transform);
  expect(transform).toContain('calc(-100%');
});

test.describe('touch', () => {
  test.use({hasTouch: true});

  test('A tap keeps the selection after the finger lifts', async ({page}) => {
    await openStory(page, 'components-organisms-trend-chart--default');
    const box = await plot(page).boundingBox();
    await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height / 2);
    await page.waitForTimeout(400);
    await expect(trend(page).locator('.tip')).toBeVisible();
    // The centre of 28 dates is index 14: Dec 5, 2026.
    await expect(readout(page)).toContainText('Dec 5, 2026');
  });
});

test('Pointer leaving the plot clears the crosshair', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  const box = await plot(page).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {steps: 3});
  await expect(trend(page).locator('.crosshair')).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(trend(page).locator('.crosshair')).toHaveCount(0);
});

test('yMax is a minimum top: data above it still fits under the axis', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  // Largest value is 122; yMax 50 must not clip it, so the axis ends at the nice tick 200.
  await setProps(page, {yMax: 50});
  await expect(trend(page).locator('.tick').last()).toHaveText('200');
});

test('Default ticks follow the board: 0, 35, 70, 105, 140', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await expect(trend(page).locator('.tick')).toHaveText(['0', '35', '70', '105', '140']);
});

test('Without yMax the axis ends at the largest value', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--edge-values');
  await expect(trend(page).locator('.tick').last()).toHaveText('1,000,000');
});

test('WithAverage draws one dashed average line', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--with-average');
  await expect(trend(page).locator('.average-line')).toHaveCount(1);
  await expect(trend(page).locator('.average-line')).toHaveAttribute('class', 'average-line');
});

test('WithStrip draws one bar per date, and zero days sit at reduced opacity', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--with-strip');
  await expect(trend(page).locator('.strip-bar')).toHaveCount(28);
  // Index 6 has no failures.
  const opacity = await trend(page).locator('.strip-bar').nth(6).evaluate((el) => getComputedStyle(el).opacity);
  expect(opacity).toBe('0.25');
});

test('Strip bars carry their date and failure count as a title', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--with-strip');
  await expect(trend(page).locator('.strip-bar').nth(24)).toHaveAttribute('title', 'Dec 15, 2026: 11 Failures');
});

test('MultiSeries draws one line per series', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--multi-series');
  await expect(trend(page).locator('.line')).toHaveCount(2);
});

test('LongText stays inside a 320px viewport and keeps the full label', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(trend(page).getByRole('group', {name: 'Conversations answered without a follow-up question this quarter for enterprise accounts'})).toHaveCount(1);
  // Long labels must not squeeze the plot out of its column.
  const plotBox = await trend(page).getByRole('group', {name: 'Conversations answered without a follow-up question this quarter for enterprise accounts'}).boundingBox();
  expect(plotBox.width).toBeGreaterThan(150);
});

test('Default at 320px has no horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default', {width: 320});
  await expectNoOverflow(page);
});

test('The focus ring is drawn inside the plot so the wrapper clip cannot cut it', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await tabTo(page, plot(page));
  const ring = await plot(page).evaluate((el) => {
    const css = getComputedStyle(el);
    return {style: css.outlineStyle, offset: parseFloat(css.outlineOffset), clipped: getComputedStyle(el.parentElement).overflow === 'hidden'};
  });
  expect(ring.style).toBe('solid');
  // A positive offset would place the ring outside the plot, where .plot-wrap clips it.
  expect(ring.offset).toBeLessThanOrEqual(0);
});

test('A single finite point is drawn as a visible dot', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await setProps(page, {dates: ['2026-12-01', '2026-12-02'], series: [{label: 'Agent runs', values: [null, 42], tone: 'series-1'}]});
  const dot = trend(page).locator('.solo');
  await expect(dot).toHaveCount(1);
  const box = await dot.boundingBox();
  expect(box.width).toBeGreaterThan(4);
  expect(box.height).toBeGreaterThan(4);
});

test('A mouse click reads the point but does not keep the tooltip after the pointer leaves', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  const box = await plot(page).boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
  await expect(trend(page).locator('.tip')).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(trend(page).locator('.tip')).toHaveCount(0);
});

test('The plot keeps vertical page scroll on touch', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  const touch = await plot(page).evaluate((el) => getComputedStyle(el).touchAction);
  expect(touch).toBe('pan-y');
});

const LONG_STRIP = 'Conversations that were escalated to a human agent after the first answer';
// One line of the 11px strip label is 16px; the label is clamped to three lines (48px).
const labelBox = (label) => label.evaluate((el) => {
  const box = el.getBoundingClientRect();
  return {width: box.width, height: box.height, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth};
});

test('Long strip labels wrap to at most three lines inside the column, with the full text in title', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--long-text', {width: 1366});
  const label = trend(page).locator('.strip-label');
  await expect(label).toHaveAttribute('title', LONG_STRIP);
  await expect(label).toHaveText(LONG_STRIP);
  expect(await label.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe('normal');
  const box = await labelBox(label);
  expect(box.height).toBeGreaterThan(20);
  expect(box.height).toBeLessThanOrEqual(49);
  expect(box.width).toBeLessThanOrEqual(72.5);
});

test('The Technical failures strip label wraps to two lines inside its 4.5rem column at 1366', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--technical-failures', {width: 1366});
  const label = trend(page).locator('.strip-label');
  await expect(label).toHaveText('Technical failures');
  const box = await labelBox(label);
  expect(box.height).toBeGreaterThan(20);
  expect(box.height).toBeLessThanOrEqual(33);
  expect(box.width).toBeLessThanOrEqual(72.5);
  expect(box.scrollWidth <= box.clientWidth).toBe(true);
});

test('Long strip labels stay clamped at three lines at 1280', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--long-text', {width: 1280});
  const label = trend(page).locator('.strip-label');
  const box = await labelBox(label);
  expect(box.height).toBeGreaterThan(20);
  expect(box.height).toBeLessThanOrEqual(49);
  expect(box.width).toBeLessThanOrEqual(72.5);
});

test('Long strip label text does not overflow at 320', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--long-text', {width: 320});
  const label = trend(page).locator('.strip-label');
  const box = await labelBox(label);
  expect(box.width).toBeLessThanOrEqual(72.5);
  expect(box.scrollWidth <= box.clientWidth).toBe(true);
  await expectNoOverflow(page);
});

test('Line and area keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-organisms-trend-chart--default');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await trend(page).locator('.line').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});
