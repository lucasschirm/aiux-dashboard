import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-feature-card';

const card = (page) => page.locator(HOST);

test('Default shows index, title, description and link', async ({page}) => {
  await openStory(page, 'components-feature-card--default');

  await expect(card(page).getByRole('heading', {level: 2, name: 'Documentation'})).toBeVisible();
  await expect(
    card(page).getByText(/Explore the AIUX docs for components/)
  ).toBeVisible();
  await expect(card(page).getByText('01 — Learn', {exact: true})).toBeVisible();
});

test('Link opens in a new tab with safe rel', async ({page}) => {
  await openStory(page, 'components-feature-card--default');

  const link = card(page).getByRole('link', {name: /Learn/});
  await expect(link).toHaveAttribute('href', 'https://developer.servicenow.com');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

test('Link is reachable with the keyboard', async ({page}) => {
  await openStory(page, 'components-feature-card--default');

  const link = card(page).getByRole('link', {name: /Learn/});
  for (let press = 0; press < 10; press += 1) {
    if (await link.evaluate((el) => el.matches(':focus'))) {
      break;
    }
    await page.keyboard.press('Tab');
  }
  await expect(link).toBeFocused();
});

test('WithoutLink renders no link and no separator', async ({page}) => {
  await openStory(page, 'components-feature-card--without-link');

  await expect(card(page).getByRole('heading', {level: 2, name: 'Documentation'})).toBeVisible();
  await expect(card(page).getByRole('link')).toHaveCount(0);
  await expect(card(page).getByText('01', {exact: true})).toBeVisible();
});

test('LongText reflows at 320px', async ({page}) => {
  await openStory(page, 'components-feature-card--long-text', {width: 320});

  const overflows = await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const body = element.shadowRoot.querySelector('.aiux-card');
    return body.scrollWidth > body.clientWidth;
  });
  expect(overflows).toBe(false);
});
