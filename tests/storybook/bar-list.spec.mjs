import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-bar-list';
const list = (page) => page.locator(HOST);

const fillWidths = (page) => list(page).locator('.fill').evaluateAll((els) => els.map((el) => el.style.width));
const fillStyles = (page) => list(page).locator('.fill').evaluateAll((els) => els.map((el) => el.getAttribute('style')));

test('Default lists every label and value in an unranked list', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  const rows = list(page).getByRole('list', {name: 'Agent runs'}).getByRole('listitem');
  await expect(rows).toHaveCount(5);
  await expect(list(page).getByText('CX Agent', {exact: true})).toBeVisible();
  await expect(list(page).getByText('1,129', {exact: true})).toBeVisible();
  await expect(list(page).locator('ol')).toHaveCount(0);
});

test('Ranked uses an ordered list and shows rank numbers', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--ranked');
  await expect(list(page).locator('ol')).toHaveCount(1);
  await expect(list(page).locator('.rank').first()).toHaveText('1');
  await expect(list(page).locator('.rank').nth(1)).toHaveText('2');
});

test('Ranked tracks are indented 18px under the label on a narrow container', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--ranked', {width: 320});
  await expect(list(page).locator('.track').first()).toHaveCSS('margin-left', '18px');
});

test('Bar widths are proportional to the largest value', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  const widths = await fillWidths(page);
  expect(widths[0]).toBe('100%');
  expect(parseFloat(widths[1])).toBeCloseTo((693 / 1129) * 100, 1);
});

test('Tracks end at the same x on a wide container so the bars share one scale', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default', {width: 1280});
  const rights = await list(page).locator('.track').evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().right)
  );
  for (const right of rights) expect(Math.abs(right - rights[0])).toBeLessThanOrEqual(1);
});

test('Values are aligned to the end of their column', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  await expect(list(page).locator('.value').first()).toHaveCSS('text-align', 'end');
});

test('valueText overrides the formatted value', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  await setProps(page, {items: [{label: 'Custom', value: 5, valueText: 'five agents'}]});
  await expect(list(page).getByText('five agents', {exact: true})).toBeVisible();
});

test('tone sets the bar colour from the series tokens', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  await setProps(page, {tone: 'series-2'});
  expect((await fillStyles(page))[0]).toContain('var(--dbp-series-2)');
});

test('EdgeValues: huge, zero, negative and missing values give finite widths', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--edge-values');
  expect(await fillWidths(page)).toEqual(['100%', '0%', '0%', '0%']);
  await expect(list(page).getByText('—', {exact: true})).toBeVisible();
  await expectFiniteSvg(page);
});

test('Empty shows the no-data text and no rows', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--empty');
  await expect(list(page).getByText('No data', {exact: true})).toBeVisible();
  await expect(list(page).getByRole('listitem')).toHaveCount(0);
});

test('Rows with an href link to it; rows without one do not', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--with-links');
  await expect(list(page).getByRole('link')).toHaveCount(2);
  await expect(list(page).getByRole('link', {name: 'CX Agent'})).toHaveAttribute('href', '#agent-cx');
  await expect(list(page).getByRole('listitem').nth(2).getByRole('link')).toHaveCount(0);
});

test('Links are underlined at all times, not only on hover', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--with-links');
  await expect(list(page).getByRole('link', {name: 'CX Agent'})).toHaveCSS('text-decoration-line', 'underline');
});

test('A link is reachable by keyboard and shows a focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--with-links');
  const link = list(page).getByRole('link', {name: 'CX Agent'});
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('A javascript: href from data renders no link and no href', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--with-links');
  await setProps(page, {items: [{label: 'Hostile', value: 5, href: 'javascript:alert(1)'}]});
  await expect(list(page).getByRole('link')).toHaveCount(0);
  await expect(list(page).getByText('Hostile', {exact: true})).toBeVisible();
  expect(await list(page).locator('[href]').count()).toBe(0);
});

test('Truncated labels carry the full label as title', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--long-text');
  const full = 'Questions about the refund policy for annual enterprise subscriptions';
  await expect(list(page).locator(`[title="${full}"]`)).toHaveCount(1);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Track height follows bar-size: md 8px, sm 6px', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  expect(Math.round((await list(page).locator('.track').first().boundingBox()).height)).toBe(8);
  await openStory(page, 'components-molecules-bar-list--with-links');
  expect(Math.round((await list(page).locator('.track').first().boundingBox()).height)).toBe(6);
});

test('Fills keep their colour in forced colours mode', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default');
  await page.emulateMedia({forcedColors: 'active'});
  const adjust = await list(page).locator('.fill').first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).toBe('none');
});

test('A long value at 1280px does not overflow and tracks still share one edge', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default', {width: 1280});
  await setProps(page, {
    items: [
      {label: 'Spend', value: 1000000, valueText: '$1,000,000.00'},
      {label: 'Runs', value: 12345678, valueText: '12,345,678 runs'},
      {label: 'Short', value: 5}
    ]
  });
  await expectNoOverflow(page);
  const rights = await list(page).locator('.track').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
  for (const right of rights) expect(Math.abs(right - rights[0])).toBeLessThanOrEqual(1);
});

test('A long value at 320px does not overflow the page', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--default', {width: 320});
  await setProps(page, {items: [{label: 'Runs', value: 12345678, valueText: '12,345,678 runs'}]});
  await expectNoOverflow(page);
});

test('A 240px column at 1280px keeps the link at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--with-links', {width: 1280});
  await list(page).evaluate((el) => {
    el.style.width = '240px';
  });
  const height = (await list(page).locator('.link').first().boundingBox()).height;
  expect(height).toBeGreaterThanOrEqual(24);
  expect(height).toBeLessThan(44);
});

test('The link is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-bar-list--with-links', {width: 320});
  expect((await list(page).locator('.link').first().boundingBox()).height).toBeGreaterThanOrEqual(44);
});
