import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-widget-detail';
const OVERLAY = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';
const host = (page) => page.locator(HOST);
const panel = (page) => page.locator(OVERLAY);
const closeButton = (page) => host(page).getByRole('button', {name: 'Close', exact: true});
const leaderboardCrumb = (page) => host(page).getByRole('button', {name: 'Leaderboard'});
const editLink = (page) => host(page).getByRole('link', {name: 'Edit widget in Admin'});

// Narrows the detail's own box while the viewport keeps its width.
const narrow = (page, width = '240px') =>
  page.evaluate((w) => {
    document.querySelector('#storybook-root').firstElementChild.style.width = w;
  }, width);

test('Default shows the name, health and active badges, the suggestion and the three sections', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await expect(host(page).getByRole('heading', {name: 'Learning credits about to expire', level: 2})).toBeVisible();
  await expect(host(page).getByText('Healthy', {exact: true})).toBeVisible();
  await expect(host(page).getByText('Active', {exact: true})).toBeVisible();
  await expect(host(page).getByText('Keep as is; consider a higher boost tier.')).toBeVisible();
  await expect(host(page).getByRole('heading', {name: 'Lifecycle funnel'})).toBeVisible();
  await expect(host(page).getByRole('heading', {name: 'Rank when shown'})).toBeVisible();
  await expect(host(page).getByText('avg 1.8', {exact: true})).toBeVisible();
  await expect(host(page).getByRole('heading', {name: 'How users engaged'})).toBeVisible();
});

test('The suggestion text sits inside the alert region', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await expect(host(page).getByRole('alert').filter({hasText: 'Keep as is; consider a higher boost tier.'})).toBeVisible();
});

test('The breadcrumb names the list and the current page is marked', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await expect(leaderboardCrumb(page)).toBeVisible();
  await expect(host(page).locator('[aria-current="page"]').filter({hasText: 'Widget'})).toBeVisible();
});

test('The Close button emits close once', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  const closes = await captureEvents(page, 'dbp-widget-detail:close');
  await closeButton(page).click();
  expect(await closes()).toHaveLength(1);
});

test('The Leaderboard breadcrumb emits close once', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  const closes = await captureEvents(page, 'dbp-widget-detail:close');
  await leaderboardCrumb(page).click();
  expect(await closes()).toHaveLength(1);
});

test('Enter on the Leaderboard breadcrumb closes the detail', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  const closes = await captureEvents(page, 'dbp-widget-detail:close');
  await tabTo(page, leaderboardCrumb(page));
  await page.keyboard.press('Enter');
  expect(await closes()).toHaveLength(1);
});

test('The Close button has a visible focus ring after keyboard focus', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await tabTo(page, closeButton(page));
  expect(await closeButton(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The edit link has a visible focus ring after keyboard focus', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await tabTo(page, editLink(page));
  expect(await editLink(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The edit link points at the Admin page', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await expect(editLink(page)).toHaveAttribute('href', 'admin');
});

test('An unsafe editHref renders no edit control at all', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await setProps(page, {
    widget: {name: 'Unsafe link', key: 'x', type: 'Action', source: 'Test', boostTier: '1', lifecycle: [], rankBins: [], engagement: [], editHref: 'javascript:alert(1)'}
  });
  await expect(host(page).getByRole('link', {name: 'Edit widget in Admin'})).toHaveCount(0);
  await expect(host(page).getByText('Edit widget in Admin', {exact: true})).toHaveCount(0);
  await expect(host(page).getByRole('button', {name: 'Close', exact: true})).toBeVisible();
});

test('A never-shown widget renders an em dash and empty states, never NaN', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--never-shown');
  await expect(host(page).getByText('avg —', {exact: true})).toBeVisible();
  await expect(host(page).getByText('No rank data yet.')).toBeVisible();
  await expect(host(page).getByText('No engagement in this period.')).toBeVisible();
  await expect(host(page).getByText('Never shown', {exact: true})).toBeVisible();
  await expect(page.getByText('NaN')).toHaveCount(0);
});

test('An empty widget shows empty states for each section', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--empty');
  await expect(host(page).getByText('No signals in this period.')).toBeVisible();
  await expect(host(page).getByText('No rank data yet.')).toBeVisible();
  await expect(host(page).getByText('No engagement in this period.')).toBeVisible();
});

test('A sparse widget with only a name renders without undefined text or empty badges', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--sparse');
  await expect(host(page).getByRole('heading', {name: 'Sparse widget', level: 2})).toBeVisible();
  await expect(page.getByText('undefined')).toHaveCount(0);
  await expect(host(page).getByText('Active', {exact: true})).toHaveCount(0);
  await expect(host(page).getByText('boost tier')).toHaveCount(0);
  await expect(host(page).locator('.badges x-2350307-dashboar-dashboard-boilerplate-status-badge')).toHaveCount(0);
});

test('Edge values produce finite chart geometry', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--edge-values');
  await expectFiniteSvg(page);
  await expect(host(page).getByRole('rowheader', {name: 'Huge'})).toBeVisible();
});

test('Long text wraps at 320px without horizontal scrolling', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Touch targets are at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default', {width: 320});
  for (const control of [closeButton(page), editLink(page)]) {
    expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

test('Desktop controls keep their desktop height inside a narrow wrapper at 1280px', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default', {width: 1280});
  await narrow(page);
  expect((await closeButton(page).boundingBox()).height).toBeLessThan(44);
  expect((await editLink(page).boundingBox()).height).toBeLessThan(44);
});

test('InDrawer keeps one level-2 heading, the panel title, and the detail is named by it', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--in-drawer');
  const headings = panel(page).getByRole('heading', {level: 2});
  await expect(headings).toHaveCount(1);
  await expect(headings).toHaveText('Learning credits about to expire');
  await expect(host(page).getByRole('region', {name: 'Learning credits about to expire'})).toBeVisible();
});

test('InDrawer puts Close and the edit link in the panel footer, not in the detail', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--in-drawer');
  await expect(closeButton(page)).toHaveCount(0);
  await expect(editLink(page)).toHaveCount(0);
  await expect(panel(page).getByRole('button', {name: 'Close', exact: true})).toBeInViewport();
  await expect(panel(page).getByRole('link', {name: 'Edit widget in Admin'})).toHaveAttribute('href', 'admin');
});

test('InDrawer footer Close emits close once', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--in-drawer');
  const closes = await captureEvents(page, 'dbp-widget-detail:close');
  await panel(page).getByRole('button', {name: 'Close', exact: true}).click();
  expect(await closes()).toHaveLength(1);
});

test('Forced colours: the footer rule uses the system text colour', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-widget-detail--default');
  const border = await host(page).locator('.foot').evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']).toContain(border);
});

test('The caption joins the present parts with the middle dot in one pattern', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await expect(host(page).locator('.caption')).toHaveText('learning_credits · Action widget · Now Learning · boost tier 2');
});

test('A partial caption joins only the parts that exist', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await setProps(page, {widget: {name: 'Partial', key: 'only_key', source: 'Now Learning', lifecycle: [], rankBins: [], engagement: []}});
  await expect(host(page).locator('.caption')).toHaveText('only_key · Now Learning');
  await setProps(page, {widget: {name: 'Key only', key: 'only_key', lifecycle: [], rankBins: [], engagement: []}});
  await expect(host(page).locator('.caption')).toHaveText('only_key');
});

test('A widget with no caption parts renders no caption element', async ({page}) => {
  await openStory(page, 'components-organisms-widget-detail--default');
  await setProps(page, {widget: {name: 'Name only', lifecycle: [], rankBins: [], engagement: []}});
  await expect(host(page).getByRole('heading', {name: 'Name only', level: 2})).toBeVisible();
  await expect(host(page).locator('.caption')).toHaveCount(0);
});
