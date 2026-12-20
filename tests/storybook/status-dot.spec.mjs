import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-status-dot';
const dot = (page) => page.locator(HOST);

test('The accessible text is the label and the dot has no visible text', async ({page}) => {
  await openStory(page, 'components-atoms-status-dot--default');
  await expect(dot(page).locator('.sr-only')).toHaveText('Healthy');
  await expect(dot(page).locator('.aiux-status')).toHaveText('');
  await expect(dot(page).locator('.aiux-status')).toHaveAttribute('aria-hidden', 'true');
});

test('Every tone maps to its status dot class', async ({page}) => {
  await openStory(page, 'components-atoms-status-dot--default');
  const tones = {
    success: 'aiux-status-success',
    warning: 'aiux-status-warning',
    serious: 'aiux-status-warning',
    error: 'aiux-status-error',
    info: 'aiux-status-info',
    primary: 'aiux-status-primary',
    neutral: 'aiux-status'
  };
  for (const [tone, cls] of Object.entries(tones)) {
    await setProps(page, {tone, label: `Tone ${tone}`});
    await expect(dot(page).locator('.aiux-status')).toHaveClass(new RegExp(cls));
    await expect(dot(page).locator('.sr-only')).toHaveText(`Tone ${tone}`);
  }
});

test('An empty label renders the dot without accessible text or errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-status-dot--default');
  await setProps(page, {label: ''});
  await expect(dot(page).locator('.sr-only')).toHaveCount(0);
  await expect(dot(page).locator('.aiux-status')).toBeAttached();
  expect(errors).toEqual([]);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-status-dot--long-text', {width: 320});
  await expectNoOverflow(page);
});
