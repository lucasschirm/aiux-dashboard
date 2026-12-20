import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-chart-legend';
const legend = (page) => page.locator(HOST);

// Computed text colour of a shadow element (.name or .value), the text token
// it should use, and the swatch colour. Text must match the token, never the
// series colour.
const colours = (page, selector) =>
  page.evaluate((sel) => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const text = host.shadowRoot.querySelector(sel);
    const swatch = host.shadowRoot.querySelector('.swatch');
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-text-secondary)';
    document.body.append(probe);
    const result = {
      text: getComputedStyle(text).color,
      token: getComputedStyle(probe).color,
      mark: getComputedStyle(swatch).backgroundColor
    };
    probe.remove();
    return result;
  }, selector);

test('Default lists every entry with its value in a named list', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  const list = legend(page).getByRole('list', {name: 'Runs by agent'});
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await expect(legend(page).getByText('CX Agent', {exact: true})).toBeVisible();
  await expect(legend(page).getByText('1,129', {exact: true})).toBeVisible();
});

test('Legend labels use a text token, never the series colour', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  const {text, token, mark} = await colours(page, '.name');
  expect(text).toBe(token);
  expect(text).not.toBe(mark);
});

test('Legend values use a text token, never the series colour', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  const {text, token, mark} = await colours(page, '.value');
  expect(text).not.toBe(mark);
  expect(text).not.toBe(token);
  // The value uses the primary text ink, not the secondary label ink.
  const primary = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-text-primary)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  expect(text).toBe(primary);
});

test('Swatches are 10 by 10 pixels with a 3px radius', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  const swatch = legend(page).locator('.swatch').first();
  const box = await swatch.boundingBox();
  expect(Math.round(box.width)).toBe(10);
  expect(Math.round(box.height)).toBe(10);
  await expect(swatch).toHaveCSS('border-top-left-radius', '3px');
});

test('Without a colour, entries take the series order', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  const styles = await legend(page).locator('.swatch').evaluateAll((els) => els.map((el) => el.getAttribute('style')));
  expect(styles[0]).toContain('var(--dbp-series-1)');
  expect(styles[1]).toContain('var(--dbp-series-2)');
  expect(styles[2]).toContain('var(--dbp-series-3)');
});

test('Grid layout arranges the entries in a CSS grid', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--grid');
  await expect(legend(page).locator('ul')).toHaveCSS('display', 'grid');
  await expect(legend(page).getByRole('listitem')).toHaveCount(4);
});

test('Table layout lists each entry with its swatch, label and value', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--table');
  const table = legend(page).getByRole('table', {name: 'Model cost'});
  await expect(table.getByRole('row')).toHaveCount(3);
  await expect(table).toContainText('Embedding model');
  await expect(table).toContainText('$14.70');
});

test('Table layout fits a 320px viewport without overflow', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--table', {width: 320});
  await expectNoOverflow(page);
  await expect(legend(page).getByRole('table', {name: 'Model cost'})).toBeVisible();
});

test('Dashed entries draw a dashed line swatch', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--dashed');
  const dashed = legend(page).locator('.swatch.dashed');
  await expect(dashed).toHaveCount(1);
  await expect(dashed).toHaveCSS('border-top-style', 'dashed');
});

test('Empty shows the no-data text and no entries', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--empty');
  await expect(legend(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(legend(page).getByRole('listitem')).toHaveCount(0);
});

test('EdgeValues renders signed and huge values without NaN', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--edge-values');
  await expect(legend(page).getByText('1,000,000', {exact: true})).toBeVisible();
  await expect(legend(page).getByText('−5', {exact: true})).toBeVisible();
  await expectFiniteSvg(page);
});

test('LongText wraps inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(legend(page).getByText('Questions about the refund policy for annual enterprise subscriptions', {exact: true})).toBeVisible();
});

test('A value stays on one line at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--long-text', {width: 320});
  const value = legend(page).locator('.value').first();
  const box = await value.boundingBox();
  const lineHeight = parseFloat(await value.evaluate((el) => getComputedStyle(el).lineHeight));
  expect(box.height).toBeLessThanOrEqual(lineHeight + 1);
});

test('Swatches keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await legend(page).locator('.swatch').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});

test('Setting new items re-renders the labels', async ({page}) => {
  await openStory(page, 'components-molecules-chart-legend--default');
  await setProps(page, {items: [{label: 'Solo', valueText: '7'}]});
  await expect(legend(page).getByRole('listitem')).toHaveCount(1);
  await expect(legend(page).getByText('Solo', {exact: true})).toBeVisible();
});
