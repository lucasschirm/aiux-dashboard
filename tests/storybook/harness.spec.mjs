import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';

test('smoke detection catches a widget whose render throws', async ({page}) => {
  // Break the number formatter before the app loads. The widget's ready-state
  // render then throws, and AIUXWidgetElement logs it instead of rethrowing.
  await page.addInitScript(() => {
    Intl.NumberFormat = function () {
      throw new Error('boom');
    };
  });

  const {errors} = await openStory(page, 'widgets-status-card--ok');
  expect(errors.some((message) => /Widget update error|boom/.test(message))).toBe(
    true
  );
});
