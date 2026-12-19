import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-breadcrumbs';
const crumbs = (page) => page.locator(HOST);

test('Default is a labelled navigation with links and a current page', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--default');
  await expect(crumbs(page).getByRole('navigation', {name: 'Breadcrumb'})).toBeVisible();
  await expect(crumbs(page).getByRole('link', {name: 'Overview'})).toHaveAttribute('href', '#overview');
  await expect(crumbs(page).getByRole('link', {name: 'Insights'})).toHaveAttribute('href', '#insights');
});

test('The last item is the current page and carries aria-current', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--default');
  await expect(crumbs(page).locator('[aria-current="page"]')).toHaveText('Analytics');
  await expect(crumbs(page).locator('[aria-current]')).toHaveCount(1);
});

test('Items with an id but no href render buttons that emit select with the id', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--with-ids');
  await expect(page.getByRole('navigation', {name: 'Trail'})).toBeVisible();
  const events = await captureEvents(page, 'dbp-breadcrumbs:select');
  const records = crumbs(page).getByRole('button', {name: 'Records'});
  await tabTo(page, records);
  expect(await records.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{id: 'records'}]);
});

test('Enter on a link navigates to its href and the focus ring is visible', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--default');
  const link = crumbs(page).getByRole('link', {name: 'Overview'});
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => location.hash)).toBe('#overview');
});

test('An empty item list renders nothing without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-breadcrumbs--default');
  await setProps(page, {items: []});
  await expect(crumbs(page).getByRole('navigation')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('LongText wraps inside a 320px viewport and keeps the full label in title', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--long-text', {width: 320});
  await expectNoOverflow(page, 'nav');
  const current = crumbs(page).locator('[aria-current="page"]');
  await expect(current).toHaveAttribute('title', 'Per-widget conversion funnel with the full attribution window and every recorded step');
});

test('Links are at least 44px tall below 40rem and 24px above', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--default', {width: 320});
  const narrow = await crumbs(page).getByRole('link', {name: 'Overview'}).boundingBox();
  expect(narrow.height).toBeGreaterThanOrEqual(44);
  await openStory(page, 'components-molecules-breadcrumbs--default', {width: 1280});
  const wide = await crumbs(page).getByRole('link', {name: 'Overview'}).boundingBox();
  expect(wide.height).toBeGreaterThanOrEqual(24);
});

test('An unsafe href from data renders no link and no href attribute', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--default');
  await setProps(page, {
    items: [
      {label: 'Hostile', href: 'javascript:alert(1)'},
      {label: 'Also hostile', href: ' java\tscript:alert(1)'},
      {label: 'Current'}
    ]
  });
  await expect(crumbs(page).getByText('Hostile', {exact: true})).toBeVisible();
  await expect(crumbs(page).locator('a')).toHaveCount(0);
  expect(await crumbs(page).locator('[href]').count()).toBe(0);
});

test('A 240px column at 1280px keeps the links at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-breadcrumbs--default', {width: 1280});
  await crumbs(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await crumbs(page).locator('.crumb').first().boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await crumbs(page).locator('.crumb').first().boundingBox()).height).toBeLessThan(44);
});
