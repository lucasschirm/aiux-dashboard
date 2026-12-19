import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';
import {
  bootUnmocked,
  listStories,
  openStory,
  storiesFromFiles,
  unmocked
} from './support/story.mjs';

// One test per story: stories run in parallel and each gets its own timeout.
for (const story of storiesFromFiles()) {
  test(`story ${story.id} renders without errors, unmocked calls or axe violations`, async ({
    page
  }) => {
    const {errors} = await openStory(page, story.id);
    expect(errors).toEqual([]);

    expect(await unmocked(page)).toEqual([]);
    expect(await bootUnmocked(page)).toEqual([]);

    const hasContent = await page.evaluate(() => {
      const element = document.querySelector('#storybook-root')?.firstElementChild;
      const text = element?.shadowRoot?.textContent || element?.textContent || '';
      return text.trim().length > 0;
    });
    expect(hasContent).toBe(true);

    const results = await new AxeBuilder({page})
      .include('#storybook-root')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test('story index matches the stories on disk', async ({request}) => {
  const onDisk = storiesFromFiles().map((story) => story.id);
  expect(onDisk.length).toBeGreaterThan(0);

  const fromIndex = (await listStories(request)).map((story) => story.id);
  expect([...fromIndex].sort()).toEqual([...onDisk].sort());
});
