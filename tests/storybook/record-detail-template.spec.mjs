import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-record-detail-template';
const page$ = (page) => page.locator(HOST);
const tab = (page, name) => page$(page).getByRole('tab', {name});

// Assigns a new data object with the given top-level fields changed, the way a page reload does.
const setData = (page, patch) =>
  page.evaluate((next) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, ...next};
  }, patch);

// Assigns a new data object whose trace.selectedId is the given node, the way a page reload does.
const setSelectedNode = (page, id) =>
  page.evaluate(async (node) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const data = structuredClone(element.data);
    data.trace.selectedId = node;
    element.data = data;
    await element.updateComplete;
  }, id);

// Track sizes (px) of the computed grid-template-columns of the split layout.
async function splitTracks(page) {
  return page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const el = host.shadowRoot.querySelector('[data-layout="split"]');
    return getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).map((v) => parseFloat(v));
  });
}

async function splitColumns(page) {
  return (await splitTracks(page)).length;
}

test('Arrow Right moves from Session turns to Execution tree and emits the view', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const events = await captureEvents(page, 'dbp-record-detail:view-change');
  await tabTo(page, tab(page, 'Session turns'));
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Execution tree')).toBeFocused();
  await expect(tab(page, 'Execution tree')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(events).toEqual([{view: 'tree'}]);
});

test('Clicking Graph emits the graph view', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const events = await captureEvents(page, 'dbp-record-detail:view-change');
  await tab(page, 'Graph').click();
  await expect.poll(events).toEqual([{view: 'graph'}]);
});

test('View in graph on a turn opens the graph view', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const events = await captureEvents(page, 'dbp-record-detail:view-change');
  await page$(page).getByRole('button', {name: 'View in graph'}).first().click();
  await expect.poll(events).toEqual([{view: 'graph'}]);
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
});

test('A node selected in the tree stays selected in the graph view', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view');
  const events = await captureEvents(page, 'dbp-record-detail:node-select');
  await page$(page).locator('button[data-id="t3"]').click();
  await expect.poll(events).toEqual([{id: 't3'}]);
  await tab(page, 'Graph').click();
  await expect(page$(page).getByRole('heading', {name: 'CES survey'})).toBeVisible();
});

test('Lookup emits the entered conversation id', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const events = await captureEvents(page, 'dbp-record-detail:lookup');
  const input = page$(page).locator('x-2350307-dashboar-dashboard-boilerplate-id-lookup input');
  await input.fill('0c02eabb');
  await page$(page).getByRole('button', {name: 'Trace', exact: true}).click();
  await expect.poll(events).toEqual([{value: '0c02eabb'}]);
});

test('The conversation id input is named Conversation ID and shows the trace id', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const input = page$(page).getByRole('textbox', {name: 'Conversation ID'});
  await expect(input).toHaveCount(1);
  await expect(input).toHaveValue('98354e68fbdd5750959ffda8beefdc1d');
});

test('A score picked on one node is cleared when another node is selected', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  const select = page$(page).getByLabel('Assessment');
  const save = page$(page).getByRole('button', {name: 'Save score'});
  await select.selectOption('helpful');
  await expect(save).toBeEnabled();
  const events = await captureEvents(page, 'dbp-record-detail:node-select');
  // A different node from the default selection (gsdr); s8 is the first CES survey card, as in the graph select spec.
  await page$(page).locator('x-2350307-dashboar-dashboard-boilerplate-execution-node', {hasText: 'CES survey'}).first().click();
  await expect.poll(events).toEqual([{id: 's8'}]);
  // No draft is left: the select shows the saved score, not the draft, and Save is disabled.
  await expect(select).toHaveValue('needs-work');
  await expect(save).toBeDisabled();
});

test('A page-driven node change clears the score draft', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  const select = page$(page).getByLabel('Assessment');
  const save = page$(page).getByRole('button', {name: 'Save score'});
  await select.selectOption('helpful');
  await expect(save).toBeEnabled();
  // Host-driven change: the page data names s8 as the selected node; no node-select event is involved.
  await page.evaluate(async () => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    const data = structuredClone(el.data);
    data.trace.selectedId = 's8';
    el.data = data;
    await el.updateComplete;
  });
  await expect(select).toHaveValue('needs-work');
  await expect(save).toBeDisabled();
});

test('The tree view stacks to 1 column at 1023, just below the 64rem split', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 1023});
  expect(await splitColumns(page)).toBe(1);
});

test('The size container is the inner frame, not the host', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const types = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return {
      host: getComputedStyle(host).containerType,
      frame: getComputedStyle(host.shadowRoot.querySelector('.frame')).containerType
    };
  });
  expect(types).toEqual({host: 'normal', frame: 'inline-size'});
});

test('The tree view splits into 2 columns at 1024', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 1024});
  expect(await splitColumns(page)).toBe(2);
});

test('The tree view splits into 2 columns at desktop 1366', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 1366});
  expect(await splitColumns(page)).toBe(2);
});

test('The split tracks keep a 3fr to 2fr ratio at 1366', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 1366});
  const [main, side] = await splitTracks(page);
  expect(main / side).toBeGreaterThan(1.4);
  expect(main / side).toBeLessThan(1.6);
});

test('The tree inspector sits in a panel beside the tree', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 1366});
  await expect(page$(page).locator('.panel x-2350307-dashboar-dashboard-boilerplate-node-inspector')).toBeVisible();
});

test('Find filters the tree without removing rows', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view');
  const rows = page$(page).locator('button[data-id]');
  const before = await rows.count();
  await page$(page).getByRole('searchbox').fill('survey');
  await expect(page$(page).locator('button[data-id="t3"]')).toBeVisible();
  await expect(rows).toHaveCount(before);
});

test('A node selected in the waterfall stays selected in the graph', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--waterfall-view');
  const events = await captureEvents(page, 'dbp-record-detail:node-select');
  await page$(page).locator('[data-id="t3"]').first().click();
  await expect.poll(events).toEqual([{id: 't3'}]);
  await tab(page, 'Graph').click();
  await expect(page$(page).getByRole('heading', {name: 'CES survey'})).toBeVisible();
});

test('A node selected in the graph emits node-select', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  const events = await captureEvents(page, 'dbp-record-detail:node-select');
  await page$(page).locator('x-2350307-dashboar-dashboard-boilerplate-execution-node', {hasText: 'CES survey'}).first().click();
  // The first CES survey card in the graph is node s8; t3 is the tree's copy of the same label.
  await expect.poll(events).toEqual([{id: 's8'}]);
});

test('View in graph filters the graph to that turn', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  await page$(page).getByRole('button', {name: 'View in graph'}).first().click();
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  await expect(page$(page).getByRole('radio', {name: 'Turn 1', checked: true})).toHaveCount(1);
});

test('The tab panel is named after the active tab', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  await expect(page$(page).getByRole('tabpanel', {name: 'Session turns'})).toHaveCount(1);
  await tab(page, 'Waterfall').click();
  await expect(page$(page).getByRole('tabpanel', {name: 'Waterfall'})).toHaveCount(1);
});

test('Save score is disabled until the score changes, then emits the node and score', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  const save = page$(page).getByRole('button', {name: 'Save score'});
  await expect(save).toBeDisabled();
  const events = await captureEvents(page, 'dbp-record-detail:score-save');
  await page$(page).getByLabel('Assessment').selectOption({index: 0});
  await expect(save).toBeEnabled();
  await save.click();
  await expect.poll(events).toEqual([{id: 'gsdr', score: await page$(page).getByLabel('Assessment').inputValue()}]);
});

test('Empty or null data renders without page errors', async ({page}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openStory(page, 'components-templates-record-detail-template--default');
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.data = null;
  });
  await expect(page$(page).locator('.page')).toBeVisible();
  expect(errors).toEqual([]);
});

test('The tree view stacks to 1 column at tablet 696', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 696});
  expect(await splitColumns(page)).toBe(1);
});

test('The tree view stacks to 1 column at mobile 390', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view', {width: 390});
  expect(await splitColumns(page)).toBe(1);
});

test('The waterfall view opens from its story state', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--waterfall-view');
  await expect(tab(page, 'Waterfall')).toHaveAttribute('aria-selected', 'true');
  await expect(page$(page).getByText('Shared recorded time axis, not a critical path.', {exact: false})).toHaveCount(1);
});

test('The graph view shows the human score select and Save', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  await expect(page$(page).getByLabel('Assessment')).toBeVisible();
  await expect(page$(page).getByRole('button', {name: 'Save score'})).toBeVisible();
});

test('A session turns error shows its message and the summary and alert still render', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--error');
  await expect(page.getByText('Could not load session turns. Try again.')).toBeVisible();
  await expect(page$(page).getByRole('heading', {name: 'vpn access issue'})).toBeVisible();
  await expect(page$(page).getByText('1 tool execution failed', {exact: false})).toBeVisible();
});

test('Empty turns show the empty state', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--empty');
  await expect(page.getByText('No session turns were recorded for this conversation.')).toBeVisible();
});

test('The warning alert names the failed tool execution', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  await expect(page$(page).getByText('1 tool execution failed', {exact: false})).toBeVisible();
});

test('Record detail does not overflow horizontally at 390', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default', {width: 390});
  await expectNoOverflow(page, '.page');
});

test('Long text does not overflow at 320', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--long-text', {width: 320});
  await expectNoOverflow(page, '.page');
});

test('A new view from the page replaces the user\'s choice', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  await tab(page, 'Graph').click();
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  const events = await captureEvents(page, 'dbp-record-detail:view-change');
  // The page moves to the tree (view was turns): the page's view replaces the user's Graph choice.
  await setData(page, {view: 'tree'});
  await expect(tab(page, 'Execution tree')).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'false');
  expect(await events()).toEqual([]);
});

test('Re-sending the same view from the page keeps the user\'s choice', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  await tab(page, 'Graph').click();
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  // A reload re-sends the page's value (turns, unchanged): the user's Graph choice stays.
  await setData(page, {view: 'turns'});
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 'Session turns')).toHaveAttribute('aria-selected', 'false');
});

test('A new selected node from the page replaces the user\'s choice', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--tree-view');
  const node = (id) => page$(page).locator(`button[data-id="${id}"]`);
  await node('t3').click();
  await expect(node('t3')).toHaveAttribute('aria-pressed', 'true');
  const events = await captureEvents(page, 'dbp-record-detail:node-select');
  // The page selects t0 (the selected node was gsdr): t0 replaces the user's t3 choice, with no node-select event.
  await setSelectedNode(page, 't0');
  await expect(node('t0')).toHaveAttribute('aria-pressed', 'true');
  await expect(node('t3')).toHaveAttribute('aria-pressed', 'false');
  expect(await events()).toEqual([]);
});

// Assigns a new data object with one score field changed, the way the page sets a save status.
const setScoreStatus = (page, status) =>
  page.evaluate(async (next) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, score: {...element.data.score, status: next}};
    await element.updateComplete;
  }, status);

test('A failed lookup shows its message inline under the ID field, not in the alert', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--lookup-error');
  const message = 'No conversation matches nope-123. Check the ID and try again.';
  // The ID field is invalid and described by the message, which is its inline error alert.
  const field = page$(page).getByRole('textbox', {name: 'Conversation ID'});
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription(message);
  const inline = page$(page).getByRole('alert').filter({hasText: message});
  await expect(inline).toHaveCount(1);
  await expect(inline).toBeVisible();
  // The warning alert keeps the failed-tool text; the lookup message is not inside it.
  await expect(page$(page).locator('aiux-alert-message', {hasText: 'No conversation matches'})).toHaveCount(0);
  await expect(page$(page).getByText('1 tool execution failed', {exact: false})).toBeVisible();
});

test('A section that is not found shows its heading and message, not the generic empty text', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--not-found-heading');
  // Exactly one heading and one message: the not-found state is shown once, in the summary, as the h1.
  await expect(page$(page).getByRole('heading', {level: 1, name: 'Conversation not found'})).toHaveCount(1);
  await expect(page$(page).getByRole('heading', {name: 'Conversation not found'})).toHaveCount(1);
  await expect(page$(page).getByText('No conversation has the ID nope.', {exact: true})).toHaveCount(1);
  await expect(page$(page).getByText('Nothing to show yet', {exact: true})).toHaveCount(0);
});

test('With no record the trace tabs, panels and failed-tool alert are not rendered', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--not-found-heading');
  await expect(page$(page).getByRole('tablist')).toHaveCount(0);
  await expect(page$(page).getByRole('tab')).toHaveCount(0);
  await expect(page$(page).getByRole('tabpanel')).toHaveCount(0);
  await expect(page$(page).locator('aiux-alert-message')).toHaveCount(0);
  // The lookup stays: it is how the user finds a record.
  await expect(page$(page).getByRole('textbox', {name: 'Conversation ID'})).toBeVisible();
});

test('A record that is still loading keeps the tabs: loading is not the same as no record', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--loading');
  await expect(page$(page).getByRole('tab')).toHaveCount(4);
});

test('A failed load shows the h1, its message and Retry in the summary place, with no tabs or panels', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--load-error');
  await expect(page$(page).getByRole('heading', {level: 1, name: 'Conversation could not be loaded'})).toHaveCount(1);
  await expect(page$(page).getByText('Could not load this conversation.', {exact: true})).toHaveCount(1);
  await expect(page$(page).getByRole('tab')).toHaveCount(0);
  await expect(page$(page).getByRole('tabpanel')).toHaveCount(0);
  await expect(page$(page).getByRole('button', {name: 'Retry'})).toHaveCount(1);
});

test('Retry in the failed summary emits retry once with no detail', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--load-error');
  const events = await captureEvents(page, 'dbp-record-detail:retry');
  await page$(page).getByRole('button', {name: 'Retry'}).click();
  await expect.poll(events).toEqual([{}]);
});

const READY_SUMMARY = {
  state: 'ready',
  stateMessage: '',
  heading: 'vpn access issue',
  meta: 'lucas.s · 18 Dec 2026',
  copyValue: '98354e68fbdd5750959ffda8beefdc1d',
  copyLabel: 'conversation sys_id',
  chips: [],
  stats: []
};
const RECORD_HEADING = 'x-2350307-dashboar-dashboard-boilerplate-record-summary h1';

test('Retry that loads the record moves focus to the record h1, not to the removed button', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--load-error');
  await page$(page).getByRole('button', {name: 'Retry'}).click();
  await setData(page, {summary: READY_SUMMARY});
  // The summary's Retry is removed (the sections' own Retry buttons are a different control).
  await expect(page$(page).locator('.section-state button.retry')).toHaveCount(0);
  await expect(page$(page).locator(RECORD_HEADING)).toBeFocused();
  await expect(page$(page).locator(RECORD_HEADING)).toHaveText('vpn access issue');
});

test('A failed retry keeps focus on the Retry button', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--load-error');
  await page$(page).getByRole('button', {name: 'Retry'}).click();
  await setData(page, {summary: {...READY_SUMMARY, state: 'error', stateMessage: 'Still could not load this conversation.'}});
  await expect(page$(page).getByRole('button', {name: 'Retry'})).toBeFocused();
  await expect(page$(page).locator(RECORD_HEADING)).toHaveCount(0);
});

test('Retry in a failed section (the view state action) emits the same retry event', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--error');
  const events = await captureEvents(page, 'dbp-record-detail:retry');
  await page$(page).getByRole('button', {name: 'Retry'}).click();
  await expect.poll(events).toEqual([{}]);
});

test('A rejected score save shows an error alert under the score form', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--score-save-error');
  const error = page$(page).getByRole('alert').filter({hasText: 'Could not save the score. Try again.'});
  await expect(error).toBeVisible();
  // The score value on screen is still the saved one.
  await expect(page$(page).getByLabel('Assessment')).toHaveValue('needs-work');
});

test('Changing the score after a failed save hides the stale error', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--score-save-error');
  await expect(page$(page).getByRole('alert').filter({hasText: 'Could not save'})).toBeVisible();
  await page$(page).getByLabel('Assessment').selectOption('helpful');
  await expect(page$(page).getByRole('alert').filter({hasText: 'Could not save'})).toHaveCount(0);
});

test('A saved score from the page is announced in the polite status region', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  await setScoreStatus(page, {state: 'saved', message: 'Score saved.'});
  await expect(page$(page).getByRole('status').filter({hasText: 'Score saved.'})).toBeVisible();
  await expect(page$(page).getByRole('alert').filter({hasText: 'Could not save'})).toHaveCount(0);
});

test('TurnSelected filters the graph to Turn 1 from the page value', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--turn-selected');
  await expect(page$(page).getByRole('radio', {name: 'Turn 1', checked: true})).toHaveCount(1);
});

test('Choosing a turn in the graph emits turn-change once with the turn value', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  const events = await captureEvents(page, 'dbp-record-detail:turn-change');
  await page$(page).getByRole('radio', {name: 'Turn 2'}).click();
  await expect(page$(page).getByRole('radio', {name: 'Turn 2', checked: true})).toHaveCount(1);
  await expect.poll(events).toEqual([{turn: '1'}]);
});

test('View in graph on a turn also emits the turn it filters to', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--default');
  const turns = await captureEvents(page, 'dbp-record-detail:turn-change');
  await page$(page).getByRole('button', {name: 'View in graph'}).first().click();
  await expect.poll(turns).toEqual([{turn: '0'}]);
});

test('A new turn from the page replaces the user\'s turn choice; a re-sent turn keeps it', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--turn-selected');
  await page$(page).getByRole('radio', {name: 'Turn 2'}).click();
  await expect(page$(page).getByRole('radio', {name: 'Turn 2', checked: true})).toHaveCount(1);
  // The page re-sends the same turn (a reload): the user's Turn 2 choice stays.
  await setData(page, {turn: '0'});
  await expect(page$(page).getByRole('radio', {name: 'Turn 2', checked: true})).toHaveCount(1);
  // The page sends a new turn: it replaces the user's choice.
  await setData(page, {turn: 'outside'});
  await expect(page$(page).getByRole('radio', {name: 'Outside turns', checked: true})).toHaveCount(1);
});

const SAVED = 'Score saved.';
const savedAlert = (page) => page$(page).getByRole('status').filter({hasText: SAVED});

test('A second save hides the previous saved status until the page answers', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  await setScoreStatus(page, {state: 'saved', message: SAVED});
  await expect(savedAlert(page)).toBeVisible();
  // Change the score (this hides the answer), then save again: the old "saved" must not come back.
  const select = page$(page).getByLabel('Assessment');
  await select.selectOption('incorrect');
  await page$(page).getByRole('button', {name: 'Save score'}).click();
  await expect(savedAlert(page)).toHaveCount(0);
  // The page's answer to this save is a new status object: it shows.
  await setScoreStatus(page, {state: 'saved', message: SAVED});
  await expect(savedAlert(page)).toBeVisible();
});

test('A new node from the page hides a stale saved status', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  await setScoreStatus(page, {state: 'saved', message: SAVED});
  await expect(savedAlert(page)).toBeVisible();
  await setSelectedNode(page, 's8');
  await expect(savedAlert(page)).toHaveCount(0);
});

test('A new status shows again after the user hid it by changing the score', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  await setScoreStatus(page, {state: 'saved', message: SAVED});
  await page$(page).getByLabel('Assessment').selectOption('helpful');
  await expect(savedAlert(page)).toHaveCount(0);
  // The same text as a new answer from the page: a new status object shows again.
  await setScoreStatus(page, {state: 'saved', message: SAVED});
  await expect(savedAlert(page)).toBeVisible();
});

test('The same status object re-sent on a reload keeps a hidden status hidden', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  await setScoreStatus(page, {state: 'saved', message: SAVED});
  await page$(page).getByLabel('Assessment').selectOption('helpful');
  await expect(savedAlert(page)).toHaveCount(0);
  // A reload re-sends the same object (unchanged identity): it stays hidden.
  await setData(page, {turn: 'all'});
  await expect(savedAlert(page)).toHaveCount(0);
});

test('A page-driven turn change emits no turn-change event', async ({page}) => {
  await openStory(page, 'components-templates-record-detail-template--graph-view');
  const events = await captureEvents(page, 'dbp-record-detail:turn-change');
  await setData(page, {turn: '0'});
  await expect(page$(page).getByRole('radio', {name: 'Turn 1', checked: true})).toHaveCount(1);
  await setData(page, {turn: 'outside'});
  await expect(page$(page).getByRole('radio', {name: 'Outside turns', checked: true})).toHaveCount(1);
  await expect.poll(events).toEqual([]);
});
