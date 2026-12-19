import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-histogram';
const histogram = (page) => page.locator(HOST);

const barHeights = (page) => histogram(page).locator('.bar').evaluateAll((els) => els.map((el) => el.style.height));

const DEFAULT_BINS = [
  ['1', '31%'],
  ['2', '22%'],
  ['3', '14%'],
  ['4', '10%'],
  ['5', '8%'],
  ['6', '5%'],
  ['7', '4%'],
  ['8', '3%'],
  ['9', '2%'],
  ['10+', '1%']
];

test('Bar heights are proportional to the largest bin', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  const heights = await barHeights(page);
  expect(heights[0]).toBe('100%');
  expect(parseFloat(heights[1])).toBeCloseTo((0.22 / 0.31) * 100, 1);
});

test('Each bar has a title with its label and value', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await expect(histogram(page).locator('[title="1: 31%"]')).toHaveCount(1);
});

test('The table alternative lists every bin with its value', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  const table = histogram(page).getByRole('table', {name: 'Rank when shown'});
  await expect(table.getByRole('row')).toHaveCount(11);
  for (const [label, value] of DEFAULT_BINS) {
    await expect(table.getByRole('row', {name: new RegExp(`^${label.replace('+', '\\+')} ${value}$`)})).toHaveCount(1);
  }
});

test('The caption is visible text under the chart', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await expect(histogram(page).getByText('Average rank 3.2', {exact: true})).toBeVisible();
});

test('AllZero draws empty bars with finite heights', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--all-zero');
  const heights = await barHeights(page);
  expect(heights).toHaveLength(10);
  for (const height of heights) expect(height).toBe('0%');
  await expectFiniteSvg(page);
});

test('EdgeValues: huge, zero and negative bins give finite heights', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--edge-values');
  expect(await barHeights(page)).toEqual(['100%', '0%', '0%']);
  await expectFiniteSvg(page);
});

test('Empty shows the no-data text and no bars', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--empty');
  await expect(histogram(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(histogram(page).locator('.bar')).toHaveCount(0);
});

test('A missing value renders as an empty bar, not NaN', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await setProps(page, {bins: [{label: 'A', value: null}, {label: 'B', value: 4}]});
  expect(await barHeights(page)).toEqual(['0%', '100%']);
  await expectFiniteSvg(page);
});

test('A bin title overrides the generated title', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await setProps(page, {bins: [{label: 'A', value: 0.5, title: 'Custom title'}, {label: 'B', value: 0.25}]});
  await expect(histogram(page).locator('[title="Custom title"]')).toHaveCount(1);
});

test('height sets the plot height in pixels', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await setProps(page, {height: 50});
  const box = await histogram(page).locator('.plot').boundingBox();
  expect(Math.round(box.height)).toBe(50);
});

test('tone sets the bar colour from the series tokens', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await setProps(page, {tone: 'series-3'});
  await expect(histogram(page).locator('.bar').first()).toHaveAttribute('style', /var\(--dbp-series-3\)/);
});

test('Bars and tick labels are separated by a 4px gap', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await expect(histogram(page).locator('.plot')).toHaveCSS('column-gap', '4px');
  await expect(histogram(page).locator('.ticks')).toHaveCSS('column-gap', '4px');
});

test('A long tick label wraps to at most two lines', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--long-text', {width: 320});
  const tick = histogram(page).locator('.tick').first();
  const box = await tick.boundingBox();
  const lineHeight = parseFloat(await tick.evaluate((el) => getComputedStyle(el).lineHeight));
  expect(box.height).toBeLessThanOrEqual(lineHeight * 2 + 1);
  await expect(tick).toHaveAttribute('title', 'Questions about the refund policy');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Bars keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-molecules-histogram--default');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await histogram(page).locator('.bar').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});
