import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-status-tracker';
const tracker = (page) => page.locator(HOST);

test('Default names the row with label and value', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  await expect(tracker(page).getByRole('img', {name: 'Last 7 runs: 5 of 7 passed'})).toBeVisible();
});

test('Each segment carries its title for hover', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  await expect(tracker(page).locator('[title]')).toHaveCount(7);
  await expect(tracker(page).locator('[title="Run 4 failed"]')).toHaveCount(1);
});

test('Segments are equal width across the row', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  const widths = await tracker(page).locator('.segment').evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().width))
  );
  expect(widths).toHaveLength(7);
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
});

test('Without a label or value the row is hidden from assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  await setProps(page, {segments: [], label: '', valueText: ''});
  await expect(tracker(page).locator('.track')).toHaveAttribute('aria-hidden', 'true');
  await expect(tracker(page).getByRole('img')).toHaveCount(0);
  await expect(tracker(page).locator('.segment')).toHaveCount(0);
});

test('Without segments the summary still names the row', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  await setProps(page, {segments: []});
  await expect(tracker(page).getByRole('img', {name: 'Last 7 runs: 5 of 7 passed'})).toBeVisible();
});

test('EdgeValues: a single segment renders without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-status-tracker--edge-values');
  await expect(tracker(page).locator('.segment')).toHaveCount(1);
  await expectFiniteSvg(page);
  expect(errors).toEqual([]);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--long-text', {width: 320});
  await expectNoOverflow(page, '.caption');
});

test('Segments are 28px tall', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  const heights = await tracker(page).locator('.segment').evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().height))
  );
  expect(heights.length).toBeGreaterThan(0);
  for (const h of heights) expect(h).toBe(28);
});

test('Tones map to the shared mark colours', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  const mapping = [
    ['success', 'dbp-status-good'],
    ['warning', 'dbp-status-warning'],
    ['error', 'dbp-status-critical'],
    ['serious', 'dbp-status-serious'],
    ['critical', 'dbp-status-critical']
  ];
  for (const [tone, token] of mapping) {
    await setProps(page, {segments: [{tone, title: `Tone ${tone}`}], caption: '', valueText: '', label: 'Tone check'});
    await expect(tracker(page).locator('.segment')).toHaveAttribute('style', new RegExp(token));
  }
});

test('The summary caption states the counts in text', async ({page}) => {
  await openStory(page, 'components-atoms-status-tracker--default');
  await expect(tracker(page).getByText('5 passed · 1 delayed · 1 failed', {exact: true})).toBeVisible();
});
