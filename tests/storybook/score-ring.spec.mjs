import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-score-ring';
const ring = (page) => page.locator(HOST);

test('Default names the score out of 100 and shows the value', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--default');
  await expect(ring(page).getByRole('img', {name: '82 out of 100'})).toBeVisible();
  await expect(ring(page).locator('.value')).toHaveText('82');
});

test('An explicit label replaces the default name', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--long-text');
  await expect(ring(page).getByRole('img', {name: /Weighted health score for the EMEA/})).toBeVisible();
});

test('Warning uses the warning status colour', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--warning');
  await expect(ring(page).locator('.arc')).toHaveAttribute('style', /dbp-status-warning/);
  await expect(ring(page).getByRole('img', {name: '54 out of 100'})).toBeVisible();
});

test('Small renders the 88px box', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--small');
  const box = await ring(page).locator('.ring').boundingBox();
  expect(Math.round(box.width)).toBe(88);
  expect(Math.round(box.height)).toBe(88);
});

test('Empty score shows an em dash and an empty ring', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--empty');
  await expect(ring(page).locator('.value')).toHaveText('—');
  await expect(ring(page).getByRole('img', {name: 'No score'})).toBeVisible();
  await expect(ring(page).locator('.arc')).toHaveCount(0);
});

test('A null score is the same empty rendering as a missing one', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-score-ring--default');
  await setProps(page, {value: null});
  await expect(ring(page).locator('.value')).toHaveText('—');
  await expect(ring(page).locator('.arc')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Scores outside 0 to 100 are clamped', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--edge-values');
  await expect(ring(page).locator('.value')).toHaveText('100');
  await setProps(page, {value: -20});
  await expect(ring(page).locator('.value')).toHaveText('0');
  await expect(ring(page).locator('.arc')).toHaveCount(0);
});

test('EdgeValues: no NaN or Infinity in any attribute', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--edge-values');
  await expectFiniteSvg(page);
  for (const value of [0, 100, 1e6, -1e6, 0.5]) {
    await setProps(page, {value});
    await expectFiniteSvg(page);
  }
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--long-text', {width: 320});
  await expectNoOverflow(page, '.caption');
});

test('Large renders the 148px box with a 12px stroke', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--default');
  const box = await ring(page).locator('.ring').boundingBox();
  expect(Math.round(box.width)).toBe(148);
  expect(Math.round(box.height)).toBe(148);
  await expect(ring(page).locator('.arc')).toHaveAttribute('stroke-width', '12');
});

test('Small uses a 9px stroke', async ({page}) => {
  await openStory(page, 'components-atoms-score-ring--small');
  await expect(ring(page).locator('.arc')).toHaveAttribute('stroke-width', '9');
});
