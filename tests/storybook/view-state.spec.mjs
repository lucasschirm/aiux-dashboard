import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-view-state';
const view = (page) => page.locator(HOST);

test('Loading announces Loading in a status region that is not aria-busy', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--loading');
  await expect(view(page).getByRole('status')).toContainText('Loading');
  // aria-busy would hold the announcement back, so the region must not carry it.
  await expect(view(page).getByRole('status')).not.toHaveAttribute('aria-busy');
});

test('Empty shows its heading and fires action with the state once on click', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--default');
  const events = await captureEvents(page, 'dbp-view-state:action');
  await expect(view(page).getByText('No conversations match', {exact: true})).toBeVisible();
  await view(page).getByRole('button', {name: 'Clear filters'}).click();
  expect(await events()).toEqual([{state: 'empty'}]);
});

test('Empty action is reachable by keyboard and shows a focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--default');
  const events = await captureEvents(page, 'dbp-view-state:action');
  const button = view(page).getByRole('button', {name: 'Clear filters'});
  await tabTo(page, button);
  expect(await button.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{state: 'empty'}]);
});

test('No access shows the lock message and no action', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--no-access');
  await expect(view(page).getByText("You don't have access to this view", {exact: true})).toBeVisible();
  await expect(view(page).getByRole('button')).toHaveCount(0);
});

test('Error Retry fires the event and the alert has role alert', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--error-state');
  const events = await captureEvents(page, 'dbp-view-state:action');
  await expect(view(page).getByRole('alert')).toContainText('Could not load this data');
  await view(page).getByRole('button', {name: 'Retry'}).click();
  expect(await events()).toEqual([{state: 'error'}]);
});

test('Preparing shows an info notice and passes progress to the meter', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--preparing');
  await expect(view(page).getByText('Preparing analytics', {exact: true})).toBeVisible();
  await expect(view(page).getByRole('status')).toContainText('Analytics are being prepared.');
  // Preparing is not urgent: it must not be an assertive alert.
  await expect(view(page).getByRole('alert')).toHaveCount(0);
  const value = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return host.shadowRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-progress-meter').value;
  });
  expect(value).toBe(40);
});

test('Stale shows the warning badge with its label', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--stale');
  const badge = view(page).locator('.aiux-badge');
  await expect(badge).toContainText('Analytics delayed · View details');
  await expect(badge).toHaveClass(/aiux-badge-warning/);
});

test('Partial shows a warning alert with its title and the notice text', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--partial');
  await expect(view(page).getByText('Partial data', {exact: true})).toBeVisible();
  await expect(view(page).getByRole('status')).toContainText('Partial: scan limit reached (50,001 rows).');
  await expect(view(page).getByRole('alert')).toHaveCount(0);
});

test('The ready state renders nothing', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--default');
  await setProps(page, {state: 'ready'});
  const children = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return host.shadowRoot.querySelectorAll('*').length;
  });
  expect(children).toBe(0);
});

test('LongText wraps inside a 320px viewport with a 44px Retry target', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--long-text', {width: 320});
  await expectNoOverflow(page);
  const retry = await view(page).getByRole('button', {name: 'Retry'}).boundingBox();
  expect(retry.height).toBeGreaterThanOrEqual(44);
});

test('A 240px column at 1280px keeps the action at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-view-state--empty', {width: 1280});
  await view(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await view(page).locator('.action').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await view(page).locator('.action').boundingBox()).height).toBeLessThan(44);
});
