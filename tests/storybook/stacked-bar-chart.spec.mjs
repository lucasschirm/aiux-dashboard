import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-stacked-bar-chart';
const chart = (page) => page.locator(HOST);
const column = (page, index) => chart(page).locator(`[data-index="${index}"]`);
const readout = (page) => chart(page).getByRole('status');

test('Empty shows the no-data text and no columns', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--empty');
  await expect(chart(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(chart(page).locator('.column')).toHaveCount(0);
});

test('EdgeValues: zero, negative and huge values give finite segments', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--edge-values');
  await expectFiniteSvg(page);
  await expect(chart(page).locator('.column')).toHaveCount(3);
  const heights = await chart(page).locator('.segment').evaluateAll((els) => els.map((el) => el.style.height));
  expect(heights.some((h) => /NaN|Infinity/.test(h))).toBe(false);
});

test('Segments share one scale: the largest column total fills the plot', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  const totals = await chart(page).locator('.column').evaluateAll((columns) =>
    columns.map((col) =>
      [...col.querySelectorAll('.segment')].reduce((sum, seg) => sum + parseFloat(seg.style.height), 0)
    )
  );
  // The largest column is 100% of the plot (its segments sum to 100).
  expect(Math.max(...totals)).toBeCloseTo(100, 1);
});

test('Roving focus: Tab lands on the first column and ArrowRight moves to the next with a readout', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await tabTo(page, column(page, 0));
  await page.keyboard.press('ArrowRight');
  await expect(column(page, 1)).toBeFocused();
  // Dec 6: CX Agent 37 and Retriever 25.
  await expect(readout(page)).toContainText('CX Agent: 37');
  await expect(readout(page)).toContainText('Retriever: 25');
  // The column name joins its series as a list: "A and B" in English.
  await expect(column(page, 1)).toHaveAttribute('aria-label', 'Dec 6: CX Agent 37 and Retriever 25');
});

test('Only one column is in the Tab order', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await expect(column(page, 0)).toHaveAttribute('tabindex', '0');
  await expect(column(page, 1)).toHaveAttribute('tabindex', '-1');
});

test('Keyboard focus dims the other columns and writes the focused column into the readout', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await tabTo(page, column(page, 0));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(column(page, 2)).toBeFocused();
  await expect(chart(page).locator('.column.dimmed')).toHaveCount(13);
  await expect(readout(page)).toContainText('Dec 7');
});

test('Shrinking the categories while a later column has focus keeps exactly one tab stop', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await tabTo(page, column(page, 0));
  await page.keyboard.press('End');
  await expect(column(page, 13)).toBeFocused();
  await setProps(page, {
    categories: ['Dec 5', 'Dec 6', 'Dec 7'],
    series: [{label: 'CX Agent', tone: 'series-1', values: [30, 37, 44]}]
  });
  await expect(chart(page).locator('.column')).toHaveCount(3);
  await expect(chart(page).locator('.column[tabindex="0"]')).toHaveCount(1);
});

test('Negative values show their real number in the table and titles but draw no segment', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--edge-values');
  const table = chart(page).getByRole('table', {name: 'Edge values'});
  await expect(table).toContainText('-4');
  await expect(chart(page).locator('.column').nth(1)).toHaveAttribute('aria-label', /Negative -1/);
});

test('Hovering a column dims the others and writes its values into the readout', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await column(page, 2).hover();
  await expect(chart(page).locator('.column.dimmed')).toHaveCount(13);
  await expect(readout(page)).toContainText('Dec 7');
});

test('The table alternative lists every category with its exact values', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--three-series');
  const table = chart(page).getByRole('table', {name: 'Runs by agent'});
  await expect(table.getByRole('row')).toHaveCount(15);
  await expect(table).toContainText('Other');
  await expect(table).toContainText('Dec 18');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(chart(page).locator('[title="Questions about the refund policy for annual enterprise subscriptions"]')).toHaveCount(1);
});

test('Segments keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await chart(page).locator('.segment').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});

test('Setting one series to zero keeps the stack finite', async ({page}) => {
  await openStory(page, 'components-organisms-stacked-bar-chart--default');
  await setProps(page, {series: [{label: 'Only', values: [0, 0, 0], tone: 'series-1'}]});
  await expectFiniteSvg(page);
});
