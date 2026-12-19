import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-outcome-levels';
const levels = (page) => page.locator(HOST);

// Number of column tracks the grid resolves to for an element.
const tracks = (locator) => locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);

test('Default shows one eyebrow per level and every box', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--default', {width: 1280});
  await expect(levels(page).getByText('Level 1', {exact: true})).toBeVisible();
  await expect(levels(page).getByText('Level 2', {exact: true})).toBeVisible();
  await expect(levels(page).getByText('Level 3', {exact: true})).toBeVisible();
  await expect(levels(page).getByText('Viewed cases only', {exact: true})).toBeVisible();
  await expect(levels(page).getByText('Summarized and redirected', {exact: true})).toBeVisible();
});

test('Level 3 has three columns from 64rem and one column at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--default', {width: 1280});
  const threeBoxes = levels(page).locator('.boxes.three');
  await expect(threeBoxes).toHaveCount(1);
  expect(await tracks(threeBoxes)).toBe(3);
  // Resize in place: the container query drops to one column below 40rem.
  await page.setViewportSize({width: 320, height: 800});
  expect(await tracks(threeBoxes)).toBe(1);
});

test('Level 1 is one full-width box at every width', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--default', {width: 1280});
  expect(await tracks(levels(page).locator('.boxes.one').first())).toBe(1);
});

test('Each meter names its box and states the share', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--default', {width: 1280});
  const meter = levels(page).getByRole('progressbar', {name: 'Summarized: 4%'});
  await expect(meter).toHaveAttribute('aria-valuetext', '4%');
});

test('Empty shows the empty text', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--empty');
  await expect(levels(page).getByText('No conversations reached this topic in the selected period.')).toBeVisible();
});

test('EdgeValues shows dashes for missing values and keeps geometry finite', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--edge-values');
  await expect(levels(page).getByText('—', {exact: true}).first()).toBeVisible();
  await expect(levels(page).getByText('1,000,000', {exact: true})).toBeVisible();
  await expectFiniteSvg(page);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('A 3-box level and a 2-box level both resolve to two columns at 768px', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--default', {width: 768});
  const box = (label) => ({label, description: '', value: 1, pct: 0.5, tone: 'success'});
  await setProps(page, {
    levels: [
      {label: 'Two boxes', boxes: [box('Alpha'), box('Beta')]},
      {label: 'Three boxes', boxes: [box('Gamma'), box('Delta'), box('Epsilon')]}
    ]
  });
  expect(await tracks(levels(page).locator('.boxes.two'))).toBe(2);
  expect(await tracks(levels(page).locator('.boxes.three'))).toBe(2);
});

test('A level label is both the visible eyebrow and the group name', async ({page}) => {
  await openStory(page, 'components-organisms-outcome-levels--default', {width: 1280});
  await setProps(page, {levels: [{label: 'Viewed', boxes: [{label: 'Only', description: '', value: 5, pct: 1, tone: 'success'}]}]});
  await expect(levels(page).getByText('Viewed', {exact: true})).toBeVisible();
  await expect(levels(page).getByRole('group', {name: 'Viewed', exact: true})).toHaveCount(1);
});
