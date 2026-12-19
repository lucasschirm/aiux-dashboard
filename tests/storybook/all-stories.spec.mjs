import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';
import {
  bootUnmocked,
  listStories,
  openStory,
  unmocked
} from './support/story.mjs';

test('every story renders without errors, unmocked calls or axe violations', async ({
  page,
  request
}) => {
  const stories = await listStories(request);
  expect(stories.length).toBeGreaterThan(0);

  for (const story of stories) {
    await test.step(story.id, async () => {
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
});
