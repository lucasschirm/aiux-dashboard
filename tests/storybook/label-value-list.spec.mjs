import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-label-value-list';
const list = (page) => page.locator(HOST);
const LONG_LABEL = 'Configuration item with a very long descriptive name used by the integration team';

const columnCount = (page) =>
  page.locator(HOST).locator('dl').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

test('Grid renders one dt and dd pair per item', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--grid', {width: 1280});
  await expect(list(page).locator('dt')).toHaveCount(6);
  await expect(list(page).locator('dd')).toHaveCount(6);
  await expect(list(page).locator('dt').first()).toHaveText('Record');
  await expect(list(page).locator('dd').first()).toHaveText('INC0012345');
});

test('Grid uses six columns at desktop width and two columns at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--grid', {width: 1280});
  expect(await columnCount(page)).toBe(6);
  await page.setViewportSize({width: 320, height: 800});
  expect(await columnCount(page)).toBe(2);
});

test('Stack puts each label and value on one row', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--stack');
  const row = await list(page).locator('.pair').first().evaluate((el) => getComputedStyle(el).flexDirection);
  expect(row).toBe('row');
});

test('Inline shows every pair', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--inline');
  await expect(list(page).locator('dt')).toHaveCount(4);
});

test('Empty shows text and no definition list', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-label-value-list--empty');
  await expect(list(page).getByText('No values', {exact: true})).toBeVisible();
  await expect(list(page).locator('dl')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('A null value renders an em dash', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--grid');
  await setProps(page, {items: [{label: 'Gap', value: null}]});
  await expect(list(page).locator('dd')).toHaveText('—');
});

test('mono items use the monospace font and tone items use a tone colour', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--grid', {width: 1280});
  const mono = await list(page).locator('dd').first().evaluate((el) => getComputedStyle(el).fontFamily);
  expect(mono).toMatch(/JetBrains|monospace/);
  const plain = await list(page).locator('dd').nth(1).evaluate((el) => getComputedStyle(el).color);
  const tone = await list(page).locator('dd').nth(2).evaluate((el) => getComputedStyle(el).color);
  expect(tone).not.toBe(plain);
});

test('LongText stays inside a 320px viewport and keeps the full label in title', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(list(page).locator('dt').first()).toHaveAttribute('title', LONG_LABEL);
});

test('Grid uses three columns between 40rem and 64rem', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--grid', {width: 800});
  expect(await columnCount(page)).toBe(3);
});

test('Grid values are 18px and only items with a title get a title on the value', async ({page}) => {
  await openStory(page, 'components-molecules-label-value-list--grid', {width: 1280});
  expect(await list(page).locator('dd').first().evaluate((el) => getComputedStyle(el).fontSize)).toBe('18px');
  await expect(list(page).locator('dd').first()).not.toHaveAttribute('title');
  await setProps(page, {items: [{label: 'Owner', value: 'Asha', title: 'Owner full name'}]});
  await expect(list(page).locator('dd')).toHaveAttribute('title', 'Owner full name');
});

test('Null items and a null list render without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-label-value-list--grid', {width: 1280});
  await setProps(page, {items: null});
  await expect(list(page).getByText('No values', {exact: true})).toBeVisible();
  await setProps(page, {items: [null, {label: 'Owner', value: 'Asha'}]});
  await expect(list(page).locator('dt')).toHaveCount(2);
  expect(errors).toEqual([]);
});
