import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-funnel-chart';
const funnel = (page) => page.locator(HOST);

const fillWidths = (page) => funnel(page).locator('.fill').evaluateAll((els) => els.map((el) => el.style.width));
const fillStyles = (page) => funnel(page).locator('.fill').evaluateAll((els) => els.map((el) => el.getAttribute('style')));
const trackHeights = (page) =>
  funnel(page).locator('.track').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));

test('Widths are relative to the first stage, which is 100%', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  const widths = await fillWidths(page);
  expect(widths[0]).toBe('100%');
  expect(parseFloat(widths[1])).toBeCloseTo((31988 / 40420) * 100, 1);
  expect(parseFloat(widths[3])).toBeCloseTo((3342 / 40420) * 100, 1);
});

test('base="previous" sizes each stage against the stage before it', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {base: 'previous'});
  const widths = (await fillWidths(page)).map((w) => parseFloat(w));
  expect(widths[0]).toBeCloseTo(100, 1);
  expect(widths[1]).toBeCloseTo((31988 / 40420) * 100, 1);
  expect(widths[2]).toBeCloseTo((5806 / 31988) * 100, 1);
  expect(widths[3]).toBeCloseTo((3342 / 5806) * 100, 1);
  await expect(funnel(page).locator('.chart').getByText('18% of previous', {exact: true})).toBeVisible();
});

test('show-drop with base="previous" annotates the drop from the previous stage', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {base: 'previous', showDrop: true});
  await expect(funnel(page).getByText('↓ 21% did not continue', {exact: true})).toBeVisible();
  await expect(funnel(page).getByText('↓ 82% did not continue', {exact: true})).toBeVisible();
});

test('A tiny non-zero stage keeps a 1% minimum width', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {
    steps: [
      {label: 'Big', value: 100000},
      {label: 'Tiny', value: 5}
    ]
  });
  expect(await fillWidths(page)).toEqual(['100%', '1%']);
});

test('The table alternative lists every stage with its exact value and share', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  const table = funnel(page).getByRole('table', {name: 'Signal funnel'});
  await expect(table.getByRole('row')).toHaveCount(5);
  for (const value of ['40,420', '31,988', '5,806', '3,342']) {
    await expect(table).toContainText(value);
  }
  await expect(table).toContainText('79%');
});

test('The table carries the step share text shown on screen', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  const table = funnel(page).getByRole('table', {name: 'Signal funnel'});
  await expect(table.getByRole('row', {name: /Shown/})).toContainText('79% of first');
});

test('The table carries the drop column when show-drop is set', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--with-drop');
  const table = funnel(page).getByRole('table', {name: 'Watchlist funnel'});
  await expect(table.getByRole('columnheader', {name: 'Did not continue'})).toHaveCount(1);
  await expect(table.getByRole('row', {name: /Action offered/})).toContainText('11%');
  await expect(table.getByRole('row', {name: /Change applied/})).toContainText('6%');
});

test('The visual stages are hidden from assistive technology', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await expect(funnel(page).locator('.chart')).toHaveAttribute('aria-hidden', 'true');
});

test('show-drop annotates the share of each stage that did not continue', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--with-drop');
  await expect(funnel(page).locator('.drop')).toHaveCount(3);
  await expect(funnel(page).getByText('↓ 11% did not continue', {exact: true})).toBeVisible();
  await expect(funnel(page).getByText('↓ 26% did not continue', {exact: true})).toBeVisible();
});

test('Without show-drop there is no drop annotation', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await expect(funnel(page).locator('.drop')).toHaveCount(0);
});

test('Sequential colours run from the darkest step for the first stage', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  const styles = await fillStyles(page);
  expect(styles[0]).toContain('var(--dbp-seq-650)');
  expect(styles[1]).toContain('var(--dbp-seq-550)');
  expect(styles[2]).toContain('var(--dbp-seq-450)');
  expect(styles[3]).toContain('var(--dbp-seq-350)');
});

test('Stages past the fourth keep the lightest step (350)', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {
    steps: [1, 2, 3, 4, 5, 6].map((n) => ({label: `Stage ${n}`, value: 100 - n}))
  });
  const styles = await fillStyles(page);
  expect(styles[4]).toContain('var(--dbp-seq-350)');
  expect(styles[5]).toContain('var(--dbp-seq-350)');
});

test('Single colour mode uses one hue for every stage', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--single');
  const styles = await fillStyles(page);
  for (const style of styles) expect(style).toContain('var(--dbp-seq-450)');
});

test('A stage colour overrides the sequence', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {steps: [{label: 'Only', value: 10, color: 'var(--color-primary)'}]});
  expect((await fillStyles(page))[0]).toContain('var(--color-primary)');
});

test('valueText and stepText override the formatted text', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {
    steps: [
      {label: 'Received', value: 40420, valueText: 'about 40k'},
      {label: 'Shown', value: 31988, stepText: 'custom share'}
    ]
  });
  await expect(funnel(page).locator('.chart').getByText('about 40k', {exact: true})).toBeVisible();
  await expect(funnel(page).locator('.chart').getByText('custom share', {exact: true})).toBeVisible();
});

test('bar-size sets the track height: sm 14px, md 18px, lg 26px', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  expect(await trackHeights(page)).toEqual([18, 18, 18, 18]);
  await setProps(page, {barSize: 'sm'});
  expect(await trackHeights(page)).toEqual([14, 14, 14, 14]);
  await setProps(page, {barSize: 'lg'});
  expect(await trackHeights(page)).toEqual([26, 26, 26, 26]);
});

test('EdgeValues: huge, zero and negative stages give finite widths', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--edge-values');
  expect(await fillWidths(page)).toEqual(['100%', '0%', '0%']);
  await expectFiniteSvg(page);
});

test('A zero first stage gives zero widths and no NaN', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await setProps(page, {steps: [{label: 'Received', value: 0}, {label: 'Shown', value: 5}]});
  expect(await fillWidths(page)).toEqual(['0%', '0%']);
  await expectFiniteSvg(page);
});

test('Empty shows the no-data text and no stages', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--empty');
  await expect(funnel(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(funnel(page).locator('.step')).toHaveCount(0);
});

test('Grid layout places label, bar and value on one row from a 40rem container', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--grid', {width: 1280});
  await expect(funnel(page).locator('.chart')).toHaveClass(/grid/);
  await expect(funnel(page).locator('.step').first()).toHaveCSS('display', 'grid');
});

test('Grid tracks end at the same x so the bars share one scale', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--grid', {width: 1280});
  const rights = await funnel(page).locator('.track').evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().right)
  );
  for (const right of rights) expect(Math.abs(right - rights[0])).toBeLessThanOrEqual(1);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--long-text', {width: 320});
  await expectNoOverflow(page);
  const full = 'Questions about the refund policy for annual enterprise subscriptions';
  await expect(funnel(page).locator(`[title="${full}"]`)).toHaveCount(1);
});

test('Fills keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--default');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await funnel(page).locator('.fill').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});

test('Long step text and 7-digit values at 1280px do not overflow and tracks share one edge', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--grid', {width: 1280});
  await setProps(page, {
    base: 'previous',
    steps: [
      {label: 'Received', value: 1234567},
      {label: 'Shown', value: 987654, stepText: 'of 1,000,000 received this quarter'},
      {label: 'Engaged', value: 456789, stepText: 'of 1,000,000 received this quarter'}
    ]
  });
  await expectNoOverflow(page);
  const rights = await funnel(page).locator('.track').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
  for (const right of rights) expect(Math.abs(right - rights[0])).toBeLessThanOrEqual(1);
});

test('In grid layout the step share sits under the value', async ({page}) => {
  await openStory(page, 'components-molecules-funnel-chart--grid', {width: 1280});
  const share = funnel(page).locator('.chart .share').first();
  const value = funnel(page).locator('.chart .value').nth(1);
  const shareBox = await share.boundingBox();
  const valueBox = await value.boundingBox();
  expect(shareBox.y).toBeGreaterThan(valueBox.y);
});
