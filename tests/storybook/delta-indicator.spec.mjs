import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-delta-indicator';
const delta = (page) => page.locator(HOST);

test('Colour follows sentiment, not direction', async ({page}) => {
  await openStory(page, 'components-atoms-delta-indicator--default');
  await setProps(page, {direction: 'down', sentiment: 'good'});
  await expect(delta(page).locator('.lux-delta')).toHaveClass(/lux-delta-up/);
  await setProps(page, {direction: 'up', sentiment: 'bad'});
  await expect(delta(page).locator('.lux-delta')).toHaveClass(/lux-delta-down/);
  await setProps(page, {direction: 'up', sentiment: 'neutral'});
  await expect(delta(page).locator('.lux-delta')).toHaveClass(/lux-delta-flat/);
});

test('The screen-reader direction word matches the direction', async ({page}) => {
  await openStory(page, 'components-atoms-delta-indicator--default');
  const words = {up: 'Up', down: 'Down', flat: 'No change'};
  for (const [direction, word] of Object.entries(words)) {
    await setProps(page, {direction});
    await expect(delta(page).locator('.sr-only')).toHaveText(word);
  }
});

test('The comparison period is the title', async ({page}) => {
  await openStory(page, 'components-atoms-delta-indicator--default');
  await expect(delta(page).locator('.lux-delta')).toHaveAttribute('title', 'Compared with the previous 28 days');
});

test('A null value renders an em dash', async ({page}) => {
  await openStory(page, 'components-atoms-delta-indicator--default');
  await setProps(page, {value: null});
  await expect(delta(page).locator('.lux-delta-text')).toHaveText('—');
});

test('Edge values render finite text and finite SVG', async ({page}) => {
  await openStory(page, 'components-atoms-delta-indicator--edge-values');
  await expect(delta(page).getByText('10,000,000', {exact: true})).toBeVisible();
  await setProps(page, {value: 0, format: 'percent'});
  await expect(delta(page).locator('.lux-delta-text')).toHaveText('0%');
  await setProps(page, {value: -0.126});
  await expect(delta(page).locator('.lux-delta-text')).toHaveText('-12.6%');
  await expectFiniteSvg(page);
});

test('LongText reflows inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-delta-indicator--long-text', {width: 320});
  await expectNoOverflow(page);
});
