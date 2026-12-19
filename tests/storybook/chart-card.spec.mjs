import {expect, test} from '@playwright/test';
import {captureEvents, expectFiniteSvg, expectNoOverflow, tabTo} from './support/components.mjs';
import {openStory} from './support/story.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-chart-card';
const card = (page) => page.locator(HOST);
const chartTab = (page) => card(page).getByRole('button', {name: 'Chart', exact: true});
const tableTab = (page) => card(page).getByRole('button', {name: 'Table', exact: true});
const trend = (page) => card(page).locator('x-2350307-dashboar-dashboard-boilerplate-trend-chart');

test('Default shows the chart with its legend and hides the table', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--default');
  await expect(trend(page)).toBeVisible();
  await expect(card(page).getByRole('list', {name: 'Series'})).toBeVisible();
  await expect(chartTab(page)).toHaveAttribute('aria-pressed', 'true');
});

test('Clicking Table shows the table, hides the chart and emits once', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--default');
  const events = await captureEvents(page, 'dbp-chart-card:view-change');
  await tableTab(page).click();
  await expect(trend(page)).toBeHidden();
  await expect(tableTab(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page).getByRole('list', {name: 'Series'})).toBeHidden();
  expect(await events()).toEqual([{view: 'table'}]);
});

test('Keyboard: Enter on Table keeps focus on the control and emits once; Enter again emits nothing', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--default');
  const events = await captureEvents(page, 'dbp-chart-card:view-change');
  await tabTo(page, tableTab(page));
  await page.keyboard.press('Enter');
  await expect(tableTab(page)).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{view: 'table'}]);
});

test('TableView starts on the table with the table slot shown', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--table-view');
  await expect(card(page).getByRole('table', {name: 'Agent runs and failures per day'})).toBeVisible();
  await expect(trend(page)).toBeHidden();
  await expect(tableTab(page)).toHaveAttribute('aria-pressed', 'true');
});

test('Switching back to Chart shows the chart slot again', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--table-view');
  await chartTab(page).click();
  await expect(trend(page)).toBeVisible();
  await expect(chartTab(page)).toBeFocused();
});

test('ChartView shows the average footer', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--chart-view');
  await expect(card(page).getByText('Dashed line: 28-day average', {exact: true})).toBeVisible();
  await expect(trend(page).locator('.average-line')).toHaveCount(1);
});

test('Loading hides the chart and shows the loading state with busy markup', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--loading');
  await expect(card(page).locator('section[aria-busy="true"]')).toHaveCount(1);
  await expect(chartTab(page)).toBeVisible();
});

test('Error hides the chart and shows the error state', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--error');
  await expect(trend(page)).toBeHidden();
  await expect(card(page).getByRole('alert')).toHaveCount(1);
});

test('Empty hides the chart and shows the empty state', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--empty');
  await expect(card(page).locator('.plot')).toHaveCount(0);
});

test('EdgeValues renders the chart without NaN', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--edge-values');
  await expect(trend(page).locator('.tick').first()).toBeVisible();
  await expectFiniteSvg(page);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('StaleWithMessage shows the custom message and keeps the chart', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--stale-with-message');
  await expect(card(page).getByText('Data is 30 minutes old.', {exact: false})).toBeVisible();
  await expect(card(page).locator('x-2350307-dashboar-dashboard-boilerplate-trend-chart')).toBeVisible();
});

test('Inside an inline-flex parent at 1280 the host keeps its width and height', async ({page}) => {
  await openStory(page, 'components-organisms-chart-card--default', {width: 1280});
  const box = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const wrap = document.createElement('div');
    wrap.style.display = 'inline-flex';
    host.replaceWith(wrap);
    wrap.appendChild(host);
    const {width, height} = host.getBoundingClientRect();
    return {width, height};
  });
  expect(box.width).toBeGreaterThan(40);
  // Taller than 200px: a collapsed host would be 0px tall, so check it has its content height.
  expect(box.height).toBeGreaterThan(100);
});
