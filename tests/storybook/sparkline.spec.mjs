import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-sparkline';
const sparkline = (page) => page.locator(HOST);

test('Default is a labelled image with the label as its name', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--default');
  await expect(sparkline(page).getByRole('img', {name: 'Agent runs, 28 days'})).toBeVisible();
  await expect(sparkline(page).locator('svg path').first()).toHaveAttribute('d', /^M/);
});

test('Decorative sparkline is hidden from assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--decorative');
  const svg = sparkline(page).locator('svg');
  await expect(svg).toHaveAttribute('aria-hidden', 'true');
  await expect(sparkline(page).getByRole('img')).toHaveCount(0);
});

test('Area draws a fill path under the line', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--area');
  await expect(sparkline(page).locator('svg path')).toHaveCount(2);
});

test('Without area only the line is drawn', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--default');
  await expect(sparkline(page).locator('svg path')).toHaveCount(1);
});

test('Empty values draw nothing but keep the box', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--default');
  await setProps(page, {values: []});
  await expect(sparkline(page).locator('svg path')).toHaveCount(0);
  const box = await sparkline(page).locator('svg').boundingBox();
  expect(box.height).toBeGreaterThan(0);
  expect(box.width).toBeGreaterThan(0);
});

test('A single point draws a flat finite line', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--default');
  await setProps(page, {values: [4]});
  await expect(sparkline(page).locator('svg path')).toHaveCount(1);
  await expectFiniteSvg(page);
});

test('Tone sets the stroke colour from the series tokens', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--default');
  await setProps(page, {tone: 'critical'});
  await expect(sparkline(page).locator('svg path').first()).toHaveAttribute('style', /dbp-status-critical/);
});

test('EdgeValues: negative, zero and huge values give finite geometry', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--edge-values');
  await expectFiniteSvg(page);
  for (const values of [[5, 5, 5], [7], [], [-1e6, 0, 1e6]]) {
    await setProps(page, {values});
    await expectFiniteSvg(page);
  }
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--long-text', {width: 320});
  await expectNoOverflow(page, '.caption');
});

test('The line is a 2px non-scaling stroke in a 120 by 32 viewBox', async ({page}) => {
  await openStory(page, 'components-atoms-sparkline--default');
  const svg = sparkline(page).locator('svg');
  await expect(svg).toHaveAttribute('viewBox', '0 0 120 32');
  const line = sparkline(page).locator('svg path.line');
  await expect(line).toHaveAttribute('vector-effect', 'non-scaling-stroke');
  await expect(line).toHaveCSS('stroke-width', '2px');
});
