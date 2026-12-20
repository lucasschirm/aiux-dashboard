import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-share-bar';
const bar = (page) => page.locator(HOST);

const widthSum = (page) =>
  page.locator(HOST).locator('.segment').evaluateAll((els) =>
    els.reduce((sum, el) => sum + parseFloat(el.style.width || '0'), 0)
  );

test('aria-label lists every segment', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  const track = bar(page).getByRole('img');
  await expect(track).toHaveAttribute('aria-label', /Answer sources: Similar issue 40\.3%/);
  const label = await track.getAttribute('aria-label');
  for (const name of ['Similar issue', 'Knowledge', 'Additional', 'No answer']) {
    expect(label).toContain(name);
  }
});

test('Each segment has a title with its label and percentage', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  await expect(bar(page).locator('[title="Knowledge 33.4%"]')).toHaveCount(1);
});

test('Widths of the segments sum to at most 100%', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  expect(await widthSum(page)).toBeLessThanOrEqual(100.01);
});

test('Remainder stays as an empty track', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--remainder');
  const sum = await widthSum(page);
  expect(sum).toBeCloseTo(80, 0);
  const track = await bar(page).locator('.track').boundingBox();
  const filled = await bar(page).locator('.segment').evaluateAll((els) => els.reduce((w, el) => w + el.getBoundingClientRect().width, 0));
  expect(filled).toBeLessThan(track.width * 0.85);
});

test('A total of zero draws an empty track', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  await setProps(page, {total: 0});
  expect(await widthSum(page)).toBe(0);
  await expect(bar(page).locator('.segment')).toHaveCount(0);
});

test('Negative shares are drawn as empty', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--edge-values');
  await setProps(page, {segments: [{label: 'Negative', value: -5}], total: 10});
  expect(await widthSum(page)).toBe(0);
});

test('An empty list is hidden from assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  await setProps(page, {segments: [], label: ''});
  await expect(bar(page).locator('.track')).toHaveAttribute('aria-hidden', 'true');
});

test('EdgeValues: huge and negative values give finite geometry', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--edge-values');
  await expectFiniteSvg(page);
  expect(await widthSum(page)).toBeCloseTo(100, 0);
  for (const total of [1, 1e6, 0]) {
    await setProps(page, {total});
    await expectFiniteSvg(page);
  }
});

test('Extra large renders the 28px track', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--extra-large');
  const box = await bar(page).locator('.track').boundingBox();
  expect(Math.round(box.height)).toBe(28);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--long-text', {width: 320});
  await expectNoOverflow(page, '.caption');
});

test('Heights follow the size: sm 12px, md 16px, lg 20px', async ({page}) => {
  for (const [size, px] of [['sm', 12], ['md', 16], ['lg', 20]]) {
    await openStory(page, 'components-atoms-share-bar--default');
    await setProps(page, {size});
    const box = await bar(page).locator('.track').boundingBox();
    expect(Math.round(box.height), size).toBe(px);
  }
});

test('Segments are separated by a 2px gap', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  await expect(bar(page).locator('.track')).toHaveCSS('column-gap', '2px');
});

test('Default segment colours follow the series order', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  const styles = await bar(page).locator('.segment').evaluateAll((els) => els.map((el) => el.getAttribute('style')));
  expect(styles[0]).toContain('var(--dbp-series-1)');
  expect(styles[1]).toContain('var(--dbp-series-2)');
  expect(styles[2]).toContain('var(--dbp-series-3)');
});

test('An explicit segment colour is applied', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--default');
  await expect(bar(page).locator('.segment').last()).toHaveAttribute('style', /var\(--color-border-default\)/);
});

test('Extra large uses a 6px track radius and 4px segment radius', async ({page}) => {
  await openStory(page, 'components-atoms-share-bar--extra-large');
  await expect(bar(page).locator('.track')).toHaveCSS('border-top-left-radius', '6px');
  await expect(bar(page).locator('.segment').first()).toHaveCSS('border-top-left-radius', '4px');
});
