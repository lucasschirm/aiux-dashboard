import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-progress-meter';
const meter = (page) => page.locator(HOST);
const bar = (page) => page.locator(HOST).locator('progress');

test('Default exposes a named progressbar with its value', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--default');
  const progressbar = meter(page).getByRole('progressbar', {name: 'Resolved rate'});
  await expect(progressbar).toBeVisible();
  await expect(bar(page)).toHaveJSProperty('value', 34);
  await expect(bar(page)).toHaveJSProperty('max', 100);
});

test('Value above the maximum is clamped to a full bar', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--edge-values');
  await expect(bar(page)).toHaveJSProperty('value', 100);
  await setProps(page, {value: -20});
  await expect(bar(page)).toHaveJSProperty('value', 0);
});

test('A missing value shows an empty bar without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-progress-meter--default');
  await setProps(page, {value: null});
  await expect(bar(page)).toHaveJSProperty('value', 0);
  expect(errors).toEqual([]);
});

test('Target draws a tick and announces the target', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--with-target');
  await expect(meter(page).getByText('Target 40', {exact: true})).toBeAttached();
  await expect(meter(page).locator('.tick')).toHaveAttribute('style', /left:\s*40%/);
  await expect(meter(page).locator('.tick')).toHaveAttribute('aria-hidden', 'true');
});

test('Small uses the compact bar height', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--small');
  await expect(bar(page)).toHaveClass(/sm/);
});

test('The value text is exposed to assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--with-target');
  await expect(bar(page)).toHaveAttribute('aria-valuetext', '34 percent, target 40 percent');
});

test('EdgeValues: no NaN or Infinity in any attribute', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--edge-values');
  await expectFiniteSvg(page);
  await setProps(page, {max: 0, target: 1e6});
  await expectFiniteSvg(page);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--long-text', {width: 320});
  await expectNoOverflow(page, '.caption');
});

test('Without a label the caption is the accessible name', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--default');
  await setProps(page, {label: ''});
  await expect(meter(page).getByRole('progressbar', {name: 'Resolved 34% of tickets'})).toBeVisible();
});

test('Without a label or caption the meter is hidden from assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--default');
  await setProps(page, {label: '', caption: ''});
  await expect(bar(page)).toHaveAttribute('aria-hidden', 'true');
  await expect(meter(page).getByRole('progressbar')).toHaveCount(0);
});

test('A target below 0 or above max stays on the bar', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--with-target');
  await setProps(page, {target: -20});
  await expect(meter(page).locator('.tick')).toHaveAttribute('style', /left:\s*0%/);
  await setProps(page, {target: 150});
  await expect(meter(page).locator('.tick')).toHaveAttribute('style', /left:\s*100%/);
});

test('A zero or invalid max falls back to 100', async ({page}) => {
  await openStory(page, 'components-atoms-progress-meter--default');
  await setProps(page, {max: 0});
  await expect(bar(page)).toHaveJSProperty('max', 100);
  await setProps(page, {max: NaN});
  await expect(bar(page)).toHaveJSProperty('max', 100);
});
