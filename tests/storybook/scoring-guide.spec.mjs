import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-scoring-guide';
const guide = (page) => page.locator(HOST);
const DAYS = 'components-organisms-scoring-guide';

test('Default lists the five pipeline steps in order', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const items = guide(page).getByRole('listitem');
  await expect(items).toHaveCount(5);
  await expect(items.first()).toContainText('3 signals');
  await expect(items.last()).toContainText('All candidates, ranked by final score');
});

test('Default scores P2, 3 days, no exposures as 74 with a labelled meter', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  await expect(guide(page).getByText('74', {exact: true})).toBeVisible();
  await expect(guide(page).getByRole('progressbar', {name: 'Final score'})).toHaveAttribute('aria-valuetext', '74 out of 100');
  await expect(guide(page).getByText(/= 74 core − 0 fatigue/)).toBeVisible();
});

test('Choosing a priority updates the score', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const priority = guide(page).getByRole('combobox', {name: 'Priority'});
  await expect(priority).toHaveValue('P2');
  await priority.selectOption('P1');
  // P1 is exempt and time 3 days is 8: core 50 + 10 + 24 = 84.
  await expect(guide(page).getByText('84', {exact: true})).toBeVisible();
});

test('The days slider moves with the keyboard and updates the final score', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const days = guide(page).getByRole('slider', {name: 'Days to deadline'});
  await tabTo(page, days);
  await page.keyboard.press('ArrowRight');
  await expect(days).toHaveValue('4');
  // 4 days gives time 6: core 40 + 10 + 18 = 68; P2 is exempt.
  await expect(guide(page).getByText('68', {exact: true})).toBeVisible();
});

test('One day and one exposure read in the singular for assistive technology', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const days = guide(page).getByRole('slider', {name: 'Days to deadline'});
  await tabTo(page, days);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(days).toHaveValue('1');
  await expect(days).toHaveAttribute('aria-valuetext', '1 day');
  const exposures = guide(page).getByRole('slider', {name: 'Exposures without engagement'});
  await tabTo(page, exposures);
  await page.keyboard.press('ArrowUp');
  await expect(exposures).toHaveValue('1');
  await expect(exposures).toHaveAttribute('aria-valuetext', '1 exposure');
});

test('A slider change reports priority, days, exposures and final score', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const events = await captureEvents(page, 'dbp-scoring-guide:change');
  await tabTo(page, guide(page).getByRole('slider', {name: 'Days to deadline'}));
  await page.keyboard.press('ArrowRight');
  await expect.poll(events).toHaveLength(1);
  expect((await events())[0]).toEqual({priority: 'P2', days: 4, exposures: 0, final: 68});
});

test('The exposures slider applies the fatigue tier with the keyboard', async ({page}) => {
  await openStory(page, `${DAYS}--high-fatigue`);
  const exposures = guide(page).getByRole('slider', {name: 'Exposures without engagement'});
  await expect(guide(page).getByText(/= 42 core − 20 fatigue/)).toBeVisible();
  await tabTo(page, exposures);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  // 5 exposures is the 10-point tier: 42 - 10 = 32.
  await expect(exposures).toHaveValue('5');
  await expect(guide(page).getByText('32', {exact: true})).toBeVisible();
});

test('An exempt card shows no fatigue', async ({page}) => {
  await openStory(page, `${DAYS}--exempt`);
  await expect(guide(page).getByText(/= 84 core − 0 fatigue/)).toBeVisible();
  await expect(guide(page).getByText('84', {exact: true})).toBeVisible();
});

test('The keyboard focus ring is visible on a slider', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const days = guide(page).getByRole('slider', {name: 'Days to deadline'});
  await tabTo(page, days);
  expect(await days.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Empty shows a message when there are no steps and no simulator', async ({page}) => {
  await openStory(page, `${DAYS}--empty`);
  await expect(guide(page).getByText('No scoring steps to show.', {exact: true})).toBeVisible();
  await expect(guide(page).getByRole('slider')).toHaveCount(0);
});

test('EdgeValues clamps days above the maximum and exposures below zero', async ({page}) => {
  await openStory(page, `${DAYS}--edge-values`);
  await expect(guide(page).getByRole('slider', {name: 'Days to deadline'})).toHaveValue('30');
  await expect(guide(page).getByRole('slider', {name: 'Exposures without engagement'})).toHaveValue('0');
  // P5 (importance 2), 30 days (time 4), no fatigue: 10 + 10 + 12 = 32.
  await expect(guide(page).getByText('32', {exact: true})).toBeVisible();
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, `${DAYS}--long-text`, {width: 320});
  await expectNoOverflow(page);
});

test('Default reflows at 320px without horizontal scroll', async ({page}) => {
  await openStory(page, `${DAYS}--default`, {width: 320});
  await expectNoOverflow(page);
  await setProps(page, {simulator: null});
  await expect(guide(page).getByRole('slider')).toHaveCount(0);
});

test('The final score is announced in a polite status region', async ({page}) => {
  await openStory(page, `${DAYS}--default`);
  const status = guide(page).getByRole('status');
  await expect(status).toHaveText('Final score 74');
  await tabTo(page, guide(page).getByRole('slider', {name: 'Days to deadline'}));
  await page.keyboard.press('ArrowRight');
  await expect(status).toHaveText('Final score 68');
});

test('The range sliders are at least 44px tall at a 320px viewport', async ({page}) => {
  await openStory(page, `${DAYS}--default`, {width: 320});
  const days = await guide(page).getByRole('slider', {name: 'Days to deadline'}).boundingBox();
  const exposures = await guide(page).getByRole('slider', {name: 'Exposures without engagement'}).boundingBox();
  expect(days.height).toBeGreaterThanOrEqual(44);
  expect(exposures.height).toBeGreaterThanOrEqual(44);
});

test('A narrow host at a 1280px viewport keeps the sliders under 44px', async ({page}) => {
  await openStory(page, `${DAYS}--default`, {width: 1280});
  await page.evaluate(async () => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.style.width = '300px';
    await el.updateComplete;
  });
  const days = await guide(page).getByRole('slider', {name: 'Days to deadline'}).boundingBox();
  const exposures = await guide(page).getByRole('slider', {name: 'Exposures without engagement'}).boundingBox();
  expect(days.height).toBeLessThan(44);
  expect(exposures.height).toBeLessThan(44);
});
