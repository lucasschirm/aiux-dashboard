import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-status-badge';
const badge = (page) => page.locator(HOST);

test('Default shows its label with the tone class', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--default');
  await expect(badge(page).getByText('Healthy', {exact: true})).toBeVisible();
  await expect(badge(page).locator('.aiux-badge')).toHaveClass(/aiux-badge-success/);
});

test('Every tone keeps its visible label and maps to a badge class', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--default');
  const tones = {
    success: 'aiux-badge-success',
    warning: 'aiux-badge-warning',
    serious: 'aiux-badge-high',
    error: 'aiux-badge-error',
    info: 'aiux-badge-info',
    neutral: 'aiux-badge-neutral',
    primary: 'aiux-badge-primary',
    unknown: 'aiux-badge-neutral'
  };
  for (const [tone, cls] of Object.entries(tones)) {
    await setProps(page, {tone, label: `Tone ${tone}`});
    await expect(badge(page).getByText(`Tone ${tone}`, {exact: true})).toBeVisible();
    await expect(badge(page).locator('.aiux-badge')).toHaveClass(new RegExp(cls));
  }
});

test('AsLink is a focusable link with the href', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--as-link');
  const link = page.getByRole('link', {name: 'Data quality: 2 notices'});
  await expect(link).toHaveAttribute('href', '#logs');
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('AsLink hit area is at least 44px tall at 320px and 24px at 1280px', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--as-link', {width: 1280});
  const link = page.getByRole('link', {name: 'Data quality: 2 notices'});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(24);
  // Resize in place (no second navigation): the 40rem media query applies.
  await page.setViewportSize({width: 320, height: 800});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
});
test('An unsafe href renders no link', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--as-link');
  await setProps(page, {href: 'javascript:alert(1)'});
  await expect(badge(page).locator('a')).toHaveCount(0);
  await expect(badge(page).getByText('Data quality: 2 notices', {exact: true})).toBeVisible();
});

test('The status dot is decorative', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--with-dot');
  await expect(badge(page).locator('.aiux-status')).toHaveAttribute('aria-hidden', 'true');
});

test('The icon is decorative and the label names the badge', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--with-icon');
  await expect(badge(page).locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(badge(page).getByText('Failed', {exact: true})).toBeVisible();
});

test('An empty label renders an empty badge without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-status-badge--default');
  await setProps(page, {label: ''});
  await expect(badge(page).locator('.aiux-badge')).toHaveText('');
  expect(errors).toEqual([]);
});

test('LongText stays inside a 320px viewport and keeps the full label in title', async ({page}) => {
  await openStory(page, 'components-atoms-status-badge--long-text', {width: 320});
  await expectNoOverflow(page, '.aiux-badge');
  const full =
    'Preview mode — changes are not recorded and every metric on this page uses sample data from the last thirty days';
  await expect(badge(page).locator('.aiux-badge')).toHaveAttribute('title', full);
});
