import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-heatmap';
const heatmap = (page) => page.locator(HOST);

test('Week draws one cell per day and two-hour slot', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--week');
  await expect(heatmap(page).locator('.cell')).toHaveCount(84);
});

test('The largest value is shaded at 100% and the smallest at 0%', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--week');
  const shades = await heatmap(page).locator('.cell').evaluateAll((els) => els.map((el) => el.style.background));
  expect(shades.some((s) => s.includes('var(--dbp-seq-650) 100%'))).toBe(true);
  // The smallest value (15) is 14% of the largest (104).
  expect(shades.some((s) => s.includes('var(--dbp-seq-650) 14%'))).toBe(true);
});

test('Each cell title names its row, column and value', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--week');
  await expect(heatmap(page).locator('.cell[title="Wed 14: 104"]')).toHaveCount(1);
});

test('The table alternative lists every value', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--week');
  const table = heatmap(page).getByRole('table', {name: 'Activity by hour'});
  await expect(table.getByRole('row')).toHaveCount(8);
  await expect(table).toContainText('104');
  await expect(table.getByRole('row', {name: /Sun/})).toContainText('32');
});

test('The legend names both ends of the ramp', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--default');
  await expect(heatmap(page).getByText('Fewer', {exact: true})).toBeVisible();
  await expect(heatmap(page).getByText('More', {exact: true})).toBeVisible();
});

test('Empty shows the no-data text and no cells', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--empty');
  await expect(heatmap(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(heatmap(page).locator('.cell')).toHaveCount(0);
});

test('EdgeValues: zero, negative, huge and missing values give no NaN', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--edge-values');
  await expect(heatmap(page).locator('.cell')).toHaveCount(6);
  const shades = await heatmap(page).locator('.cell').evaluateAll((els) => els.map((el) => el.style.background));
  expect(shades.some((s) => /NaN|Infinity/.test(s))).toBe(false);
  await expect(heatmap(page).locator('.cell[title="Zero A: 0"]')).toHaveCount(1);
  // The real value is in the title; only the shade is clamped.
  await expect(heatmap(page).locator('.cell[title="Negative A: -3"]')).toHaveCount(1);
  await expect(heatmap(page).locator('.cell[title="Negative B: —"]')).toHaveCount(1);
  await expect(heatmap(page).getByRole('table').getByText('1,000,000', {exact: true})).toHaveCount(1);
});

test('All-zero values shade every cell to the empty colour', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--default');
  await setProps(page, {values: [[0, 0], [0, 0]], rows: ['A', 'B'], columns: ['x', 'y']});
  const shades = await heatmap(page).locator('.cell').evaluateAll((els) => els.map((el) => el.style.background));
  for (const s of shades) expect(s).toContain('0%');
});

test('Custom legend text replaces the default Fewer and More', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--long-text');
  await expect(heatmap(page).getByText('Few runs', {exact: true})).toBeVisible();
  await expect(heatmap(page).getByText('Many runs', {exact: true})).toBeVisible();
  await expect(heatmap(page).getByText('Fewer', {exact: true})).toHaveCount(0);
});

test('LongText stays inside a 320px viewport and keeps the full row label', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(heatmap(page).locator('[title="Questions about the refund policy for annual enterprise subscriptions"]')).toHaveCount(1);
});

test('Cells keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-organisms-heatmap--week');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await heatmap(page).locator('.cell').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});
