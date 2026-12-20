import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-node-inspector';
const inspector = (page) => page.locator(HOST);

test('One polite live region announces the selection and persists when it changes', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--default');
  const live = inspector(page).locator('[aria-live="polite"]');
  await expect(live).toHaveCount(1);
  await expect(live).toContainText('GSDR AI search tool');
  await expect(live).toContainText('Failed');
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector('[aria-live]').dataset.marker = 'kept';
  });
  await setProps(page, {node: null});
  await expect(live).toHaveText('No node selected');
  await expect(live).toHaveAttribute('data-marker', 'kept');
  await expect(inspector(page).getByRole('heading', {name: 'Select a node'})).toHaveCount(0);
});

test('The empty state and the content are not inside the live region', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--no-selection');
  await expect(inspector(page).getByText('Select a node', {exact: true})).toBeVisible();
  await expect(inspector(page).locator('[aria-live="polite"] h2')).toHaveCount(0);
});

test('An extra slot renders below the payloads with its timing and heading', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--with-extra');
  await expect(inspector(page).getByRole('heading', {level: 2, name: 'Check if current user is from support'})).toBeVisible();
  await expect(inspector(page).getByText(/^Started \+0 ms/)).toBeVisible();
  await expect(inspector(page).getByText('Reviewer note: retry is queued for the next turn.', {exact: true})).toBeVisible();
});

test('The recorded error keeps a visible edge in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-node-inspector--failed');
  const style = await inspector(page).locator('pre.recorded').evaluate((el) => getComputedStyle(el).borderTopStyle);
  expect(style).toBe('solid');
});

test('Scores switches the view and emits view-change', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--default');
  const events = await captureEvents(page, 'dbp-node-inspector:view-change');
  await inspector(page).getByRole('button', {name: 'Scores'}).click();
  await expect.poll(events).toEqual([{view: 'scores'}]);
  await expect(inspector(page).getByRole('button', {name: 'Scores'})).toHaveAttribute('aria-pressed', 'true');
  await expect(inspector(page).getByText('Outcome: Failed', {exact: true})).toBeVisible();
});

test('Preview is pressed by default and Enter on Scores switches to it', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--default');
  await expect(inspector(page).getByRole('button', {name: 'Preview'})).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, inspector(page).getByRole('button', {name: 'Scores'}));
  await page.keyboard.press('Enter');
  await expect(inspector(page).getByRole('button', {name: 'Scores'})).toHaveAttribute('aria-pressed', 'true');
});

test('A failed execution shows its recorded error and the Failed status', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--failed');
  await expect(inspector(page).getByText('Timeout after 5000 ms calling https://search-host/v2/query')).toBeVisible();
  await expect(inspector(page).getByText('Failed', {exact: true})).toBeVisible();
});

test('An LLM execution shows its token and model badges', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--llm');
  await expect(inspector(page).getByText('18,402 → 611 tokens', {exact: true})).toBeVisible();
  await expect(inspector(page).getByText('Large model · v2', {exact: true})).toBeVisible();
});

test('No selection shows the empty state', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--no-selection');
  await expect(inspector(page).getByText('Select a node', {exact: true})).toBeVisible();
});

test('An execution without a label renders no empty heading', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--empty');
  await expect(inspector(page).locator('h2')).toHaveCount(0);
  await expect(inspector(page).getByText('Not recorded', {exact: true})).toBeVisible();
});

test('Missing fields render as a dash or Not recorded, never undefined', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--empty');
  await expect(inspector(page).getByText('Not recorded', {exact: true})).toBeVisible();
  await expect(inspector(page).getByText('undefined')).toHaveCount(0);
  await expect(inspector(page).getByText('NaN')).toHaveCount(0);
});

test('Payload regions are focusable and named', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--default');
  const region = inspector(page).getByRole('region', {name: 'Request'});
  await region.focus();
  await expect(region).toBeFocused();
});

test('Long text fits a 320px container without horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-node-inspector--long-text', {width: 320});
  await expectNoOverflow(page);
});
