import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-trace-tree';
const tree = (page) => page.locator(HOST);
const row = (page, name) => tree(page).getByRole('button', {name: new RegExp(name)});

test('Arrow keys move focus between rows and Home and End jump to the ends', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await tabTo(page, row(page, 'Default VA Workflow'));
  await page.keyboard.press('ArrowDown');
  await expect(row(page, 'Resolution Retriever')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(row(page, 'Default VA Workflow')).toBeFocused();
  await page.keyboard.press('End');
  await expect(tree(page).locator('button[data-id="llm"]')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(row(page, 'Default VA Workflow')).toBeFocused();
});

test('Only one row is in the tab order', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await expect(tree(page).locator('button[tabindex="0"]')).toHaveCount(1);
  await expect(tree(page).locator('button[tabindex="-1"]')).toHaveCount(17);
});

test('Enter on a row emits select with its id', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  const events = await captureEvents(page, 'dbp-trace-tree:select');
  // Roving tab stop: only the first row is in the Tab order, so focus the GSDR row directly.
  await tree(page).locator('button[data-id="gsdr"]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(events).toEqual([{id: 'gsdr'}]);
});

test('The selected row is pressed; a click on another row emits its id and the host moves the press', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--selected');
  await expect(tree(page).locator('button[data-id="gsdr"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(row(page, 'Default VA Workflow')).toHaveAttribute('aria-pressed', 'false');
  const events = await captureEvents(page, 'dbp-trace-tree:select');
  await tree(page).locator('button[data-id="t3"]').click();
  await expect.poll(events).toEqual([{id: 't3'}]);
  // Controlled: the story does not feed the selection back, so the press stays on gsdr.
  await expect(tree(page).locator('button[data-id="gsdr"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Failed rows carry a Failed badge as text, not only colour', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  // Three recorded nodes failed: the plan, the GSDR tool call and its step.
  await expect(tree(page).locator('x-2350307-dashboar-dashboard-boilerplate-status-badge')).toHaveCount(3);
  await expect(row(page, 'Default VA Workflow').getByText('Failed', {exact: true})).toHaveCount(1);
});

test('Filter dims non-matching rows without removing them and announces the count', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--filtered');
  await expect(tree(page).getByRole('status')).toHaveText('5 of 18 executions match');
  await expect(tree(page).locator('li.dim')).toHaveCount(13);
  await expect(tree(page).locator('button')).toHaveCount(18);
});

test('Dimmed rows mute their kind chip and status dot as well as the label', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--filtered');
  // Thirteen non-matching rows, each with a muted kind chip and a muted status dot.
  await expect(tree(page).locator('li.dim .muted')).toHaveCount(26);
  await expect(tree(page).locator('li:not(.dim) .muted')).toHaveCount(10);
});

test('A single recorded execution reads in the singular, and a one-node match too', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await setProps(page, {nodes: [{id: 'only', kind: 'STEP', label: 'Only step', status: 'ok', ms: 5, start: 0, depth: 0, turn: -1}]});
  await expect(tree(page).getByText('1 recorded execution', {exact: true})).toBeVisible();
  await setProps(page, {filter: 'Only'});
  await expect(tree(page).getByRole('status')).toHaveText('1 of 1 execution matches');
});

test('Status dots name running and unrecorded rows for screen readers', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await setProps(page, {
    nodes: [
      {id: 'r', kind: 'STEP', label: 'Still running', status: 'running', ms: null, start: 0, depth: 0, turn: -1},
      {id: 'u', kind: 'STEP', label: 'Unrecorded step', status: null, ms: null, start: 0, depth: 0, turn: -1}
    ]
  });
  await expect(tree(page).locator('.sr-only', {hasText: 'Running'})).toHaveCount(1);
  await expect(tree(page).locator('.sr-only', {hasText: 'Not recorded'})).toHaveCount(1);
});

test('Selected and focused rows keep a visible state in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-trace-tree--selected');
  const pressed = await tree(page).locator('button[data-id="gsdr"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  const plain = await tree(page).locator('button[data-id="plan"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pressed).not.toBe(plain);
});

test('Empty shows the zero count and no rows', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--empty');
  await expect(tree(page).getByText('0 recorded executions', {exact: true})).toBeVisible();
  await expect(tree(page).locator('button')).toHaveCount(0);
});

test('Focus ring is visible on a focused row', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await tabTo(page, row(page, 'Default VA Workflow'));
  const outline = await row(page, 'Default VA Workflow').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
});

test('Rows are at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default', {width: 320});
  const height = await row(page, 'Default VA Workflow').evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(44);
});

test('A narrow host at 1280px keeps rows under 44px: targets follow the viewport, not the component width', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await tree(page).evaluate((el) => {
    el.style.width = '240px';
  });
  const height = await row(page, 'Default VA Workflow').evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeLessThan(44);
});

test('Long labels fit a 320px container without horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('hide-total hides the idle count but still announces filter matches', async ({page}) => {
  await openStory(page, 'components-organisms-trace-tree--default');
  await setProps(page, {hideTotal: true});
  const status = page.locator(HOST).getByRole('status');
  await expect(status).toHaveText('');
  await setProps(page, {filter: 'LLM'});
  await expect(status).toContainText('executions match');
});
