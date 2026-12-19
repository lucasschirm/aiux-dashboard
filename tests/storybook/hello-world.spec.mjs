import {expect, test} from '@playwright/test';
import {calls, openStory} from './support/story.mjs';

test('Default shows the mocked greeting at text-4xl', async ({page}) => {
  await openStory(page, 'widgets-hello-world--default');

  const greeting = page.getByText('Hello from a mock server script');
  await expect(greeting).toBeVisible();
  await expect(greeting).toHaveCSS('font-size', '36px');
});

test('Fallback shows the built-in greeting when the server returns no greeting', async ({
  page
}) => {
  await openStory(page, 'widgets-hello-world--fallback');

  await expect(page.getByText('Hello from AIUX!')).toBeVisible();
  // The constructor default also shows without the mock, so prove the mock was called.
  expect(await calls(page, '/widget/')).toHaveLength(1);
});
