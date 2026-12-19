import {mkdirSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';
import {storiesFromFiles} from '../storybook/support/story.mjs';

// Widths cover a small phone, tablet and desktop. Templates are measured as
// the page content area: phone, tablet beside the 72px rail, desktop beside
// the sidebar, and a wide desktop.
const COMPONENT_WIDTHS = [320, 768, 1280];
const TEMPLATE_WIDTHS = [390, 696, 1024, 1366];
const OUT = 'visual-results';

const stories = storiesFromFiles().filter((story) => story.title.startsWith('Components/'));

async function open(page, id, theme, width, height) {
  await page.setViewportSize({width, height});
  await page.goto(
    `/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=theme:${theme}`
  );
  await page.waitForSelector('body.sb-show-main, body.sb-show-errordisplay');
  const failed = await page.evaluate(() =>
    document.body.classList.contains('sb-show-errordisplay')
  );
  expect(failed, `Storybook could not render ${id}`).toBe(false);
  await page.evaluate(async () => {
    const element = document.querySelector('#storybook-root')?.firstElementChild;
    await element?.updateComplete;
  });
  await page.waitForLoadState('networkidle');
  // Let container queries, fonts and transitions settle before measuring.
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(150);
}

for (const story of stories) {
  const isTemplate = story.title.startsWith('Components/Templates/');
  const widths = isTemplate ? TEMPLATE_WIDTHS : COMPONENT_WIDTHS;
  // Full-page screenshots grow to the content; a short viewport keeps
  // component images small.
  const height = isTemplate ? 900 : 360;
  for (const theme of ['light', 'dark']) {
    test(`visual ${story.id} ${theme}`, async ({page}) => {
      mkdirSync(`${OUT}/${story.id}`, {recursive: true});
      for (const width of widths) {
        await open(page, story.id, theme, width, height);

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
