import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-kind-chip';
const chip = (page) => page.locator(HOST);

test('Default shows the STEP kind text', async ({page}) => {
  await openStory(page, 'components-atoms-kind-chip--default');
  await expect(chip(page).getByText('STEP', {exact: true})).toBeVisible();
  await expect(chip(page).locator('.kind-chip')).toHaveClass(/kind-STEP/);
});

test('Every kind renders its text with its tone classes', async ({page}) => {
  await openStory(page, 'components-atoms-kind-chip--default');
  const tones = {
    PLAN: ['aiux-badge-primary'],
    RUN: ['aiux-badge-success'],
    STEP: ['aiux-badge-neutral', 'aiux-badge-soft'],
    TOOL: ['aiux-badge-warning'],
    LLM: ['aiux-badge-info'],
    GROUP: ['aiux-badge-neutral', 'aiux-badge-soft']
  };
  for (const [kind, classes] of Object.entries(tones)) {
    await setProps(page, {kind, label: ''});
    await expect(chip(page).getByText(kind, {exact: true})).toBeVisible();
    for (const cls of classes) {
      await expect(chip(page).locator('.kind-chip')).toHaveClass(new RegExp(cls));
    }
  }
});

test('An unknown kind uses the neutral soft tone and keeps the given text', async ({page}) => {
  await openStory(page, 'components-atoms-kind-chip--default');
  await setProps(page, {kind: 'BOGUS', label: 'Custom step'});
  await expect(chip(page).getByText('Custom step', {exact: true})).toBeVisible();
  await expect(chip(page).locator('.kind-chip')).toHaveClass(/aiux-badge-neutral/);
  await expect(chip(page).locator('.kind-chip')).toHaveClass(/aiux-badge-soft/);
});

test('An empty label falls back to the kind text', async ({page}) => {
  await openStory(page, 'components-atoms-kind-chip--default');
  await setProps(page, {kind: 'LLM', label: ''});
  await expect(chip(page).locator('.kind-chip')).toHaveText('LLM');
});

test('LongText truncates within a 320px viewport with the full text in title', async ({page}) => {
  await openStory(page, 'components-atoms-kind-chip--long-text', {width: 320});
  const label = await chip(page).locator('.kind-chip').getAttribute('title');
  expect(label).toMatch(/GSDR AI search tool/);
  const fits = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const box = host.shadowRoot.querySelector('.kind-chip').getBoundingClientRect();
    return {
      page: document.documentElement.scrollWidth - window.innerWidth,
      chip: box.width
    };
  });
  // The chip truncates with an ellipsis, so its own scrollWidth is larger by design.
  expect(fits.page, 'page scrolls horizontally').toBeLessThanOrEqual(0);
  expect(fits.chip, 'chip wider than the viewport').toBeLessThanOrEqual(320);
});
