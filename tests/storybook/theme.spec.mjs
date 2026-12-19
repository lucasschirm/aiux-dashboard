import {expect, test} from '@playwright/test';
import {AppTheme} from '../../src/lux/theme.js';
import {openStory} from './support/story.mjs';

// --radius-selector is declared by the base theme variables (0.5rem) and by the
// app theme shape block (AppTheme.shape.selector_radius). Equal specificity, so
// the block that comes later in <head> wins. The app block must win.
test('app theme overrides base theme variables', async ({page}) => {
  await openStory(page, 'widgets-status-card--ok');

  const value = await page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue('--radius-selector')
      .trim()
  );
  expect(value).toBe(AppTheme.shape.selector_radius);
});
