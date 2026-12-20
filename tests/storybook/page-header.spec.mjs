import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-page-header';
const header = (page) => page.locator(HOST);

test('Default shows the eyebrow above a single h1', async ({page}) => {
  await openStory(page, 'components-molecules-page-header--default');
  await expect(header(page).getByText('Workspace', {exact: true})).toBeVisible();
  await expect(header(page).getByRole('heading', {level: 1, name: 'Overview'})).toBeVisible();
  await expect(header(page).getByRole('heading')).toHaveCount(1);
});

test('Breadcrumbs replace the eyebrow and the last crumb is the current page', async ({page}) => {
  await openStory(page, 'components-molecules-page-header--with-breadcrumbs');
  await expect(header(page).getByRole('navigation', {name: 'Breadcrumb'})).toBeVisible();
  await expect(header(page).getByText('Workspace', {exact: true})).toHaveCount(0);
  await expect(header(page).locator('[aria-current="page"]')).toHaveText('Analytics');
  await expect(header(page).getByRole('heading', {level: 1, name: 'Conversation analytics'})).toBeVisible();
});

test('An empty heading renders no h1 and no errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-page-header--empty');
  await expect(header(page).getByRole('heading')).toHaveCount(0);
  await expect(header(page).getByText('Workspace', {exact: true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('Badges sit beside the title and actions sit on the right at 1280px', async ({page}) => {
  await openStory(page, 'components-molecules-page-header--with-badges-and-actions', {width: 1280});
  await expect(header(page).getByText('Analytics delayed · View details')).toBeVisible();
  await expect(header(page).getByRole('button', {name: 'Refresh'})).toBeVisible();
  await expect(header(page).getByRole('button', {name: 'Export'})).toBeVisible();
  await expect(header(page).getByText('Which cards users see, act on and finish, per widget.')).toBeVisible();
  await expect(header(page).getByText('Data as of Dec 2, 2026, 2:14 AM')).toBeVisible();
  const geometry = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const h1 = host.shadowRoot.querySelector('h1').getBoundingClientRect();
    const intro = host.shadowRoot.querySelector('.intro').getBoundingClientRect();
    const badge = host.querySelector('[slot="badges"]').getBoundingClientRect();
    const action = host.querySelector('[slot="actions"]').getBoundingClientRect();
    return {h1: [h1.top, h1.bottom], introRight: intro.right, badge: [badge.top, badge.bottom], actionLeft: action.left};
  });
  // The badge shares the title line: their vertical extents overlap.
  expect(geometry.badge[0]).toBeLessThan(geometry.h1[1]);
  expect(geometry.badge[1]).toBeGreaterThan(geometry.h1[0]);
  // Actions sit to the right of the intro column, not below it.
  expect(geometry.actionLeft).toBeGreaterThanOrEqual(geometry.introRight - 1);
});

test('At 320px the actions stack full width and the title shrinks to 24px', async ({page}) => {
  await openStory(page, 'components-molecules-page-header--with-badges-and-actions', {width: 320});
  const host = await header(page).boundingBox();
  const refresh = await header(page).getByRole('button', {name: 'Refresh'}).boundingBox();
  expect(refresh.width).toBeGreaterThanOrEqual(host.width - 4);
  const size = await header(page).locator('h1').evaluate((el) => getComputedStyle(el).fontSize);
  expect(size).toBe('24px');
});

test('LongText wraps inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-page-header--long-text', {width: 320});
  await expectNoOverflow(page, '.header');
});

test('Inside an inline-flex parent at 1280 the host keeps its width and height', async ({page}) => {
  await openStory(page, 'components-molecules-page-header--default', {width: 1280});
  const box = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const wrap = document.createElement('div');
    wrap.style.display = 'inline-flex';
    host.replaceWith(wrap);
    wrap.appendChild(host);
    const {width, height} = host.getBoundingClientRect();
    return {width, height};
  });
  expect(box.width).toBeGreaterThan(40);
  expect(box.height).toBeLessThan(200);
});
