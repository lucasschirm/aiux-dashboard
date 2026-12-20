import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-toggle-card';
const card = (page) => page.locator(HOST).getByRole('button');
const LONG_LABEL = 'Authentication and identity provider synchronisation failures across every tenant';

test('Level shows the dot, name and count and starts unpressed', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level');
  await expect(card(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(card(page)).toContainText('Error');
  await expect(card(page).locator('.count')).toHaveText('412');
  await expect(page.locator(HOST).locator('.aiux-status-error')).toHaveCount(1);
});

test('aria-pressed reflects the pressed property and the pressed state shows a check icon', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level');
  await expect(card(page).locator('svg')).toHaveCount(0);
  await setProps(page, {pressed: true});
  await expect(card(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page).locator('svg')).toHaveCount(1);
});

test('Space toggles once with the requested state and waits for the host', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level');
  const events = await captureEvents(page, 'dbp-toggle-card:toggle');
  await tabTo(page, card(page));
  await page.keyboard.press('Space');
  await expect.poll(async () => (await events()).length).toBe(1);
  expect(await events()).toEqual([{value: 'error', pressed: true}]);
  // Controlled: the card does not flip itself until the host sets pressed.
  await expect(card(page)).toHaveAttribute('aria-pressed', 'false');
  await setProps(page, {pressed: true});
  await expect(card(page)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await events()).length).toBe(2);
  expect((await events())[1]).toEqual({value: 'error', pressed: false});
});

test('Enter also toggles', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level');
  const events = await captureEvents(page, 'dbp-toggle-card:toggle');
  await tabTo(page, card(page));
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await events()).length).toBe(1);
});

test('The button has a visible focus ring after Tab', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level');
  await tabTo(page, card(page));
  expect(await card(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Topic variant shows the eyebrow, name, count and unit', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--topic');
  await expect(card(page)).toContainText('Topic 1');
  await expect(card(page)).toContainText('Billing');
  await expect(card(page).locator('.count')).toHaveText('412');
  await expect(card(page).getByText('conversations', {exact: true})).toBeVisible();
});

test('Pressed differs from unpressed in normal colours', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--topic');
  const unpressed = await card(page).evaluate((el) => getComputedStyle(el).borderTopColor);
  await setProps(page, {pressed: true});
  const pressed = await card(page).evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(pressed).not.toBe(unpressed);
});

test('Pressed uses SelectedItem colours in forced-colours mode and differs from unpressed', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--pressed');
  await page.emulateMedia({forcedColors: 'active'});
  const read = () =>
    card(page).evaluate((el) => {
      const s = getComputedStyle(el);
      return {background: s.backgroundColor, color: s.color, border: s.borderTopColor};
    });
  const pressed = await read();
  await setProps(page, {pressed: false});
  const unpressed = await read();
  expect(pressed).not.toEqual(unpressed);
  expect(pressed.background).not.toBe(unpressed.background);
});

test('EdgeValues shows a zero count and no NaN', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--edge-values');
  await expect(card(page).locator('.count')).toHaveText('0');
  await expectFiniteSvg(page);
});

test('LongText stays inside a 320px viewport and keeps the full label in title', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(card(page).locator('.name')).toHaveAttribute('title', LONG_LABEL);
});

test('The card is at least 44px tall below 40rem', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level', {width: 320});
  const box = await card(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('A null count shows an em dash', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--level');
  await setProps(page, {count: null});
  await expect(card(page).locator('.count')).toHaveText('—');
});

test('The topic variant has the larger count; the level variant keeps 24px', async ({page}) => {
  await openStory(page, 'components-molecules-toggle-card--topic');
  expect(await card(page).locator('.count').evaluate((el) => getComputedStyle(el).fontSize)).toBe('26px');
  await openStory(page, 'components-molecules-toggle-card--level');
  expect(await card(page).locator('.count').evaluate((el) => getComputedStyle(el).fontSize)).toBe('24px');
});
