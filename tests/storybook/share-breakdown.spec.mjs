import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-share-breakdown';
const card = (page) => page.locator(HOST);

test('Default table legend lists each segment with its detail and value', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default');
  const table = card(page).getByRole('table', {name: 'Model cost'});
  await expect(table.getByRole('cell', {name: '3.1M tok', exact: true})).toBeVisible();
  await expect(table.getByRole('cell', {name: '$121.40', exact: true})).toBeVisible();
  await expect(table.getByRole('cell', {name: '$48.10', exact: true})).toBeVisible();
  await expect(table.getByRole('cell', {name: '$14.70', exact: true})).toBeVisible();
  // The model without a price shows an em dash, not a number.
  await expect(table.getByRole('cell', {name: '—', exact: true})).toBeVisible();
});

test('The share bar names every segment for screen readers', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default');
  const bar = card(page).getByRole('img', {name: /^Model cost:/});
  await expect(bar).toHaveAttribute('aria-label', /Large model/);
  await expect(bar).toHaveAttribute('aria-label', /Embedding model/);
  await expect(card(page).getByText('Estimate', {exact: true})).toBeVisible();
});

test('GridLegend shows the outcome legend as a labelled grid', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--grid-legend');
  const legend = card(page).getByRole('list', {name: 'Legend'});
  await expect(legend.getByText('Resolved', {exact: true})).toBeVisible();
  await expect(legend.getByText('34%', {exact: true})).toBeVisible();
  await expect(legend.getByText('60%', {exact: true})).toBeVisible();
});

test('GridLegend uses the 28px share bar', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--grid-legend');
  const bar = card(page).getByRole('img', {name: /^Question outcomes:/});
  expect((await bar.boundingBox()).height).toBeCloseTo(28, 0);
});

test('InlineLegend shows each source with its share', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--inline-legend');
  const legend = card(page).getByRole('list', {name: 'Legend'});
  await expect(legend.getByText('Similar issue', {exact: true})).toBeVisible();
  await expect(legend.getByText('40%', {exact: true})).toBeVisible();
});

test('PartialNote shows the partial-data warning as text', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--partial-note');
  const note = card(page).getByText('1 model has no configured price, so the total is partial.');
  await expect(note).toBeVisible();
  await expect(note.locator('xpath=ancestor::p[1]')).toHaveAttribute('style', /--color-warning/);
});

test('Empty shows No data and keeps the heading', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--empty');
  await expect(card(page).getByRole('heading', {name: 'Model cost'})).toBeVisible();
  await expect(card(page).getByText('No data', {exact: true})).toBeVisible();
});

test('EdgeValues keeps every SVG geometry finite and formats the compact total', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--edge-values');
  await expect(card(page).getByText('1.5M', {exact: true})).toBeVisible();
  await expectFiniteSvg(page);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Default reflows at 320px without horizontal scroll', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default', {width: 320});
  await expectNoOverflow(page);
});

test('Each swatch is painted in its segment colour', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default');
  const swatchColor = await card(page).locator('.swatch').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const segmentColor = await card(page).locator('.segment').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(swatchColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(swatchColor).toBe(segmentColor);
});

test('Default segments take about 66, 26 and 8 percent of the bar; the unpriced one none', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default');
  const pcts = await card(page).locator('.segment').evaluateAll((els) => els.map((el) => parseFloat(el.style.width)));
  expect(pcts[0]).toBeCloseTo(66, 0);
  expect(pcts[1]).toBeCloseTo(26, 0);
  expect(pcts[2]).toBeCloseTo(8, 0);
  expect(pcts[3] ?? 0).toBe(0);
});

test('GridLegend segments take about 34, 4, 2 and 60 percent', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--grid-legend');
  const pcts = await card(page).locator('.segment').evaluateAll((els) => els.map((el) => parseFloat(el.style.width)));
  expect(pcts[0]).toBeCloseTo(34, 0);
  expect(pcts[1]).toBeCloseTo(4, 0);
  expect(pcts[2]).toBeCloseTo(2, 0);
  expect(pcts[3]).toBeCloseTo(60, 0);
});

test('The table names its column headers for screen readers', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default');
  const table = card(page).getByRole('table', {name: 'Model cost'});
  await expect(table.getByRole('columnheader', {name: 'Segment', exact: true})).toHaveCount(1);
  await expect(table.getByRole('columnheader', {name: 'Detail', exact: true})).toHaveCount(1);
  await expect(table.getByRole('columnheader', {name: 'Value', exact: true})).toHaveCount(1);
});

test('The table drops the Detail column when no segment has detail', async ({page}) => {
  await openStory(page, 'components-organisms-share-breakdown--default');
  await setProps(page, {segments: [{label: 'A', value: 3}, {label: 'B', value: 1}]});
  const table = card(page).getByRole('table', {name: 'Model cost'});
  await expect(table.getByRole('columnheader', {name: 'Detail', exact: true})).toHaveCount(0);
  await expect(table.getByRole('columnheader', {name: 'Value', exact: true})).toHaveCount(1);
});
