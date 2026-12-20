import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-turn-card';
const turn = (page) => page.locator(HOST);
const STORY = 'components-organisms-turn-card';

test('Default names the turn heading and lists every execution step', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  await expect(turn(page).getByRole('heading', {level: 2, name: 'Turn 1'})).toBeVisible();
  await expect(turn(page).getByRole('button', {name: 'View in graph'})).toBeVisible();
  await expect(turn(page).getByRole('listitem')).toHaveCount(6);
  await expect(turn(page).getByText('GSDR AI search tool')).toBeVisible();
  await expect(turn(page).getByText('Failed', {exact: true})).toBeVisible();
});

test('The execution disclosure is open by default and summarises the agent', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  const details = turn(page).locator('details');
  await expect(details).toHaveJSProperty('open', true);
  await expect(turn(page).getByText('Resolution Retriever · 6 steps · 12.9 s')).toBeVisible();
});

test('The execution disclosure toggles with the keyboard', async ({page}) => {
  await openStory(page, `${STORY}--collapsed`);
  const details = turn(page).locator('details');
  const summary = turn(page).locator('summary');
  await expect(details).toHaveJSProperty('open', false);
  await tabTo(page, summary);
  await page.keyboard.press('Enter');
  await expect(details).toHaveJSProperty('open', true);
  await page.keyboard.press('Space');
  await expect(details).toHaveJSProperty('open', false);
});

test('The summary shows a visible focus ring', async ({page}) => {
  await openStory(page, `${STORY}--collapsed`);
  const summary = turn(page).locator('summary');
  await tabTo(page, summary);
  expect(await summary.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('View in graph reports the turn number once per click', async ({page}) => {
  await openStory(page, `${STORY}--collapsed`);
  const events = await captureEvents(page, 'dbp-turn-card:view-graph');
  await turn(page).getByRole('button', {name: 'View in graph'}).click();
  await expect.poll(events).toHaveLength(1);
  expect((await events())[0]).toEqual({n: 2});
});

test('WithFailure shows the failed step and the error score', async ({page}) => {
  await openStory(page, `${STORY}--with-failure`);
  await expect(turn(page).getByText('Tool failed', {exact: true})).toBeVisible();
  await expect(turn(page).getByText('Failed', {exact: true})).toBeVisible();
});

test('Empty shows dashes and empty messages, with no list', async ({page}) => {
  await openStory(page, `${STORY}--empty`);
  await expect(turn(page).getByText('No steps recorded.', {exact: true})).toBeVisible();
  await expect(turn(page).getByText('No scores recorded.', {exact: true})).toBeVisible();
  await expect(turn(page).getByText('—', {exact: true}).first()).toBeVisible();
  await expect(turn(page).getByRole('listitem')).toHaveCount(0);
});

test('EdgeValues formats zero and long durations and never shows NaN', async ({page}) => {
  await openStory(page, `${STORY}--edge-values`);
  await expect(turn(page).getByText('0 ms', {exact: true})).toBeVisible();
  await expect(turn(page).getByText('2h 00m', {exact: true})).toBeVisible();
  const text = await turn(page).evaluate((el) => el.shadowRoot.textContent);
  expect(text).not.toMatch(/NaN|Infinity/);
});

test('Columns go 4, then 2, then 1 as the card narrows', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  const columns = turn(page).locator('.column');
  await expect(columns).toHaveCount(4);
  const tops = await columns.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);

  await openStory(page, `${STORY}--default`, {width: 320});
  const stacked = await turn(page).locator('.column').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(stacked).size).toBe(4);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, `${STORY}--long-text`, {width: 320});
  await expectNoOverflow(page);
});

test('Default reflows at 320px without horizontal scroll', async ({page}) => {
  await openStory(page, `${STORY}--default`, {width: 320});
  await expectNoOverflow(page);
});

test('Touch targets are at least 44px tall at a 320px viewport', async ({page}) => {
  await openStory(page, `${STORY}--default`, {width: 320});
  const graph = await turn(page).getByRole('button', {name: 'View in graph'}).boundingBox();
  const summary = await turn(page).locator('summary').boundingBox();
  expect(graph.height).toBeGreaterThanOrEqual(44);
  expect(summary.height).toBeGreaterThanOrEqual(44);
});

test('A narrow host at a 1280px viewport keeps the controls under 44px', async ({page}) => {
  await openStory(page, `${STORY}--default`, {width: 1280});
  await page.evaluate(async () => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.style.width = '300px';
    await el.updateComplete;
  });
  const graph = await turn(page).getByRole('button', {name: 'View in graph'}).boundingBox();
  const summary = await turn(page).locator('summary').boundingBox();
  expect(graph.height).toBeLessThan(44);
  expect(summary.height).toBeLessThan(44);
});
