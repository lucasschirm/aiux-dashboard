import {expect, test} from '@playwright/test';
import {calls, openStory, setWidgetMock} from './support/story.mjs';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-card';
const HOST = TAG;

const refreshButton = (page) =>
  page.locator(HOST).getByRole('button', {name: 'Refresh'});

test('Ok shows count and OK success badge', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');

  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await expect(page.getByText('OK', {exact: true})).toHaveClass(
    /aiux-badge-success/
  );
});

test('Warning and Critical map to warning and error badges', async ({page}) => {
  await openStory(page, 'widgets-status-card--warning');
  await expect(page.getByText('Warning', {exact: true})).toHaveClass(
    /aiux-badge-warning/
  );

  await openStory(page, 'widgets-status-card--critical');
  await expect(page.getByText('Critical', {exact: true})).toHaveClass(
    /aiux-badge-error/
  );
});

test('LargeCount groups digits', async ({page}) => {
  await openStory(page, 'widgets-status-card--large-count');

  await expect(page.getByText('1,234', {exact: true})).toBeVisible();
});

test('LargeCount survives a POSIX html lang', async ({page}) => {
  // The widget runtime reports a failed render as a console error, not a page
  // error, and keeps the previous DOM, so check both channels.
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await openStory(page, 'widgets-status-card--large-count');
  await expect(page.getByText('1,234', {exact: true})).toBeVisible();

  await page.evaluate(() => {
    document.documentElement.lang = 'en_US';
  });
  await setWidgetMock(page, TAG, {count: 1234, level: 'critical'});
  await refreshButton(page).click();

  await expect(page.getByText('1,234', {exact: true})).toBeVisible();
  await expect(refreshButton(page)).not.toHaveAttribute('aria-disabled');
  expect(errors).toEqual([]);
});

test('Loading is announced', async ({page}) => {
  await openStory(page, 'widgets-status-card--loading');

  await expect(page.getByRole('status')).toHaveText('Loading status…');
});

test('Error offers Retry that recovers', async ({page}) => {
  await openStory(page, 'widgets-status-card--error');

  await expect(page.getByRole('alert')).toHaveText('Could not load status.');
  await setWidgetMock(page, TAG, {count: 5, level: 'ok'});
  await page.locator(HOST).getByRole('button', {name: 'Retry'}).click();

  await expect(page.getByText('5', {exact: true})).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('Forbidden shows access message without Retry', async ({page}) => {
  await openStory(page, 'widgets-status-card--forbidden');

  await expect(page.getByRole('alert')).toHaveText(
    'You do not have access to this data.'
  );
  await expect(
    page.locator(HOST).getByRole('button', {name: 'Retry'})
  ).toHaveCount(0);
});

test('Refresh refetches and emits status-card-refresh', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();

  await page.evaluate(() => {
    window.addEventListener('status-card-refresh', (event) => {
      window.__statusCardDetail = event.detail;
    });
  });
  await setWidgetMock(page, TAG, {count: 8, level: 'ok'});
  await refreshButton(page).click();

  await expect(page.getByText('8', {exact: true})).toBeVisible();
  expect(await page.evaluate(() => window.__statusCardDetail)).toEqual({
    count: 8,
    level: 'ok'
  });
  expect(await calls(page, '/widget/')).toHaveLength(1);
});

test('Refresh keeps focus and previous data while reloading', async ({
  page
}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await setWidgetMock(page, TAG, {count: 8, level: 'ok'}, {delay: 2000});

  const refresh = refreshButton(page);
  const section = page.locator(HOST).locator('section');
  await refresh.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await expect(section).toHaveAttribute('aria-busy', 'true');
  await expect(refresh).toHaveAttribute('aria-disabled', 'true');
  await expect(refresh).toBeFocused();

  await expect(page.getByText('8', {exact: true})).toBeVisible();
  await expect(section).not.toHaveAttribute('aria-busy');
  await expect(refresh).not.toHaveAttribute('aria-disabled');
  await expect(refresh).toBeFocused();
});

test('Refresh does not steal focus the user moved elsewhere', async ({
  page
}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await setWidgetMock(page, TAG, {count: 8, level: 'ok'}, {delay: 2000});

  await refreshButton(page).focus();
  await page.keyboard.press('Enter');

  // Move focus to a control outside the card while the request is in flight.
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.id = 'elsewhere';
    button.textContent = 'Elsewhere';
    document.body.append(button);
    button.focus();
  });
  await expect(page.locator('#elsewhere')).toBeFocused();

  await expect(page.getByText('8', {exact: true})).toBeVisible();
  await expect(page.locator('#elsewhere')).toBeFocused();
});

test('Retry moves focus to Refresh after recovery', async ({page}) => {
  await openStory(page, 'widgets-status-card--error');
  await expect(page.getByRole('alert')).toHaveText('Could not load status.');
  await setWidgetMock(page, TAG, {count: 5, level: 'ok'});

  const retry = page.locator(HOST).getByRole('button', {name: 'Retry'});
  await retry.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByText('5', {exact: true})).toBeVisible();
  await expect(refreshButton(page)).toBeFocused();
});

test('Double Refresh sends one request', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();

  await setWidgetMock(page, TAG, {count: 8, level: 'ok'}, {delay: 300});
  // Dispatch both clicks in one task, before Lit re-renders the loading state.
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const button = [...element.shadowRoot.querySelectorAll('button')].find(
      (candidate) => candidate.textContent.trim() === 'Refresh'
    );
    button.click();
    button.click();
  });

  await expect(page.getByText('8', {exact: true})).toBeVisible();
  expect(await calls(page, '/widget/')).toHaveLength(1);
});

test('Refresh is keyboard operable', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await setWidgetMock(page, TAG, {count: 3, level: 'ok'});

  const refresh = refreshButton(page);
  for (let press = 0; press < 10; press += 1) {
    if (await refresh.evaluate((el) => el.matches(':focus'))) {
      break;
    }
    await page.keyboard.press('Tab');
  }
  await expect(refresh).toBeFocused();

  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page, '/widget/')).length).toBe(1);
});

test('Server receives widget options', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();

  const [first] = await calls(page, '/widget/');
  expect(first.body.options).toMatchObject({
    table: 'incident',
    filter: 'active'
  });
  expect(first.body.options).not.toHaveProperty('query');
});

test('LongHeading reflows at 320px', async ({page}) => {
  await openStory(page, 'widgets-status-card--long-heading', {width: 320});

  const overflows = await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const section = element.shadowRoot.querySelector('section');
    return section.scrollWidth > section.clientWidth;
  });
  expect(overflows).toBe(false);
});

test('Platform and app Tailwind sheets apply', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');

  await expect(page.getByText('OK', {exact: true})).not.toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)'
  );
  // Platform sheet: .aiux-badge sets a 1.5rem height.
  await expect(page.getByText('OK', {exact: true})).toHaveCSS(
    'height',
    '24px'
  );
  await expect(page.locator(HOST).locator('section')).toHaveCSS(
    'min-width',
    '256px'
  );
});

test('Failed Refresh moves focus to Retry', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await setWidgetMock(page, TAG, null, {status: 500});

  await refreshButton(page).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('alert')).toHaveText('Could not load status.');
  await expect(
    page.locator(HOST).getByRole('button', {name: 'Retry'})
  ).toBeFocused();
});

test('Failed Retry keeps focus on Retry', async ({page}) => {
  await openStory(page, 'widgets-status-card--error');
  await expect(page.getByRole('alert')).toHaveText('Could not load status.');

  const retry = page.locator(HOST).getByRole('button', {name: 'Retry'});
  await retry.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(retry).toBeFocused();
});

test('Forbidden after Refresh focuses the access message', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');
  await expect(page.getByText('3', {exact: true})).toBeVisible();
  await setWidgetMock(page, TAG, {error: 'forbidden'});

  await refreshButton(page).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('alert')).toHaveText(
    'You do not have access to this data.'
  );
  await expect(page.getByRole('alert')).toBeFocused();
});
