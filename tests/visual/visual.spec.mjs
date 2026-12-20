import {mkdirSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {expect, test as base} from '@playwright/test';
import {gotoStory, storiesFromFiles} from '../storybook/support/story.mjs';

// Widths cover a small phone, tablet and desktop. Templates are measured as
// the page content area: phone, tablet beside the 72px rail, desktop beside
// the sidebar, and a wide desktop.
const COMPONENT_WIDTHS = [320, 768, 1280];
const TEMPLATE_WIDTHS = [390, 696, 1024, 1366];
const OUT = 'visual-results';

// Component stories, plus the route pages (Pages/<Name>, measured like templates).
// Pages/Shared holds the base-class demo, which has no design to compare with.
const stories = storiesFromFiles().filter(
  (story) =>
    story.title.startsWith('Components/') ||
    (story.title.startsWith('Pages/') && !story.title.startsWith('Pages/Shared/'))
);

// Context options the project sets (device and baseURL), for the shared context.
const CONTEXT_OPTIONS = ['viewport', 'userAgent', 'deviceScaleFactor', 'isMobile', 'hasTouch', 'baseURL'];

// Each test still loads its story in a new page, but the pages of one worker
// share a browser context, so its HTTP cache keeps Storybook's ~220 modules
// between tests instead of fetching them from the shared dev server for every
// test. Visual tests only navigate, screenshot and run axe, and no story
// writes cookies or storage, so the context holds no other state.
const test = base.extend({
  workerContext: [
    async ({browser}, use, workerInfo) => {
      const projectUse = workerInfo.project.use;
      const options = Object.fromEntries(
        CONTEXT_OPTIONS.filter((key) => key in projectUse).map((key) => [key, projectUse[key]])
      );
      const context = await browser.newContext(options);
      await use(context);
      await context.close();
    },
    {scope: 'worker'}
  ],
  page: async ({workerContext}, use) => {
    const page = await workerContext.newPage();
    await use(page);
    await page.close();
  }
});

/**
 * Waits until a loaded story is still: two frames for layout, container
 * queries and ResizeObserver callbacks, every Lit element's update (including
 * nested shadow roots), web fonts, then every finite animation and transition
 * in the document and its shadow roots.
 */
function settle(page) {
  return page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    const shadowHosts = (root, found = []) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) {
          found.push(el);
          shadowHosts(el.shadowRoot, found);
        }
      }
      return found;
    };
    await frame();
    await frame();
    await Promise.all(shadowHosts(document).map((el) => el.updateComplete));
    await document.fonts?.ready;
    const animations = [document, ...shadowHosts(document).map((el) => el.shadowRoot)]
      .flatMap((root) => root.getAnimations())
      .filter((animation) => animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime));
    await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
    await frame();
  });
}

for (const story of stories) {
  const isTemplate = story.title.startsWith('Components/Templates/') || story.title.startsWith('Pages/');
  const widths = isTemplate ? TEMPLATE_WIDTHS : COMPONENT_WIDTHS;
  // Full-page screenshots grow to the content; a short viewport keeps
  // component images small.
  const height = isTemplate ? 900 : 360;
  for (const theme of ['light', 'dark']) {
    test(`visual ${story.id} ${theme}`, async ({page}) => {
      mkdirSync(`${OUT}/${story.id}`, {recursive: true});
      // Each width gets its own page load, so every screenshot shows the story
      // as first rendered at that width. Resizing a loaded story, or
      // remounting it in place, changes pixels (the execution graph frames
      // itself once; remounted inputs anti-alias their corners differently).
      for (const width of widths) {
        await page.setViewportSize({width, height});
        // The shared context's HTTP cache serves repeat loads; see `test` above.
        await gotoStory(page, story.id, {globals: {theme}, cacheResponses: false});
        await settle(page);
        // Chrome commits some work only once the page is idle with no frames
        // requested: re-snapping a scroll-snap row after a programmatic scroll,
        // and dropping the layers of a finished slide-in. No event or animation
        // reports either, and a fullPage screenshot resizes the viewport, so
        // without this idle gap the analytics topic row (390px) renders
        // unsnapped and overlay corners anti-alias differently. Kept from the
        // original settle; the 500 ms `networkidle` wait before it is gone.
        await page.waitForTimeout(150);

        await page.waitForFunction(
          (expected) => document.body.getAttribute('data-theme') === expected,
          theme,
          {timeout: 5000}
        );

        const overflow = await page.evaluate(() => ({
          page: document.documentElement.scrollWidth - window.innerWidth
        }));
        expect(overflow.page, `${story.id} overflows the page at ${width}px (${theme})`).toBeLessThanOrEqual(0);

        await page.screenshot({path: `${OUT}/${story.id}/${width}-${theme}.png`, fullPage: true});
      }

      if (theme === 'dark') {
        const results = await new AxeBuilder({page})
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(results.violations).toEqual([]);
      }
    });
  }
}
