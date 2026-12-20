import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow} from './support/components.mjs';
import {navigations, templateData} from './support/pages.mjs';

const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-record-detail-template';
const BASE_PATH = '/aiux/dashboard-boilerplate';
const ID = '98354e68fbdd5750959ffda8beefdc1d';
const story = (name) => `pages-record-detail--${name}`;
const root = (page) => page.locator(TEMPLATE);
const tab = (page, name) => root(page).getByRole('tab', {name});
const data = (page) => templateData(page, TEMPLATE);
const lookup = (page) => root(page).getByRole('textbox', {name: 'Conversation ID'});

test('Default sets the document title and shows the conversation with the default view', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Conversation');
  await expect(root(page)).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'vpn access issue'})).toBeVisible();
  await expect(tab(page, 'Session turns')).toHaveAttribute('aria-selected', 'true');
  const current = await data(page);
  expect(current.traceId).toBe(ID);
  expect(current.view).toBe('turns');
  expect(current.turns.items).toHaveLength(2);
  expect(current.trace.selectedId).toBe('gsdr');
  expect(current.back.href).toBe(`${BASE_PATH}/records`);
});

test('DeepLinked restores the graph view and the failed node on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  await expect(root(page).getByLabel('Assessment')).toHaveValue('needs-work');
  const current = await data(page);
  expect(current.view).toBe('graph');
  expect(current.trace.selectedId).toBe('gsdr');
  expect(current.score.value).toBe('needs-work');
  expect(await navigations(page)).toEqual([]);
});

test('NotFound shows the not-found message with a link back to the records', async ({page}) => {
  const {errors} = await openStory(page, story('not-found'));
  expect(errors).toEqual([]);
  // The not-found heading is the page's h1, in the summary's place; exactly one message.
  await expect(root(page).getByRole('heading', {level: 1, name: 'Conversation not found'})).toHaveCount(1);
  await expect(root(page).getByRole('heading', {name: 'Conversation not found'})).toHaveCount(1);
  await expect(root(page).getByText('No conversation has the ID nope.', {exact: true})).toHaveCount(1);
  await expect(root(page).getByText('Nothing to show yet', {exact: true})).toHaveCount(0);
  // No record, so no trace tabs and no panels.
  await expect(root(page).getByRole('tablist')).toHaveCount(0);
  await expect(root(page).getByRole('tab')).toHaveCount(0);
  await expect(root(page).getByRole('tabpanel')).toHaveCount(0);
  const back = root(page).getByRole('link', {name: 'Back to results'});
  await expect(back).toHaveAttribute('href', `${BASE_PATH}/records`);
  const current = await data(page);
  expect(current.summary.state).toBe('empty');
  expect(current.turns.items).toEqual([]);
  expect(current.trace.nodes).toEqual([]);
});

test('Retry after a failed load reloads the record and replaces the error with it', async ({page}) => {
  await openStory(page, story('default'));
  // The loader reports a failed load: no record, the error flag set. The page shows the error state.
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.setLoaderData({
      state: {...element.state},
      result: null,
      error: true,
      params: {...element.params},
      basePath: element.basePath,
      pagePath: element.pagePath
    });
  });
  await expect(root(page).getByRole('heading', {level: 1, name: 'Conversation could not be loaded'})).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result)).toBeNull();
  await root(page).getByRole('button', {name: 'Retry'}).click();
  // The reload fetched the record: the result is now set and the record is on screen, with no navigation.
  await expect(root(page).getByRole('heading', {level: 1, name: 'vpn access issue'})).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result?.id)).toBe(ID);
  // The Retry button is gone; focus moved to the record heading instead of the body.
  await expect(root(page).getByRole('heading', {level: 1, name: 'vpn access issue'})).toBeFocused();
  expect(await navigations(page)).toEqual([]);
});

test('A record that is found keeps the h1 title and the trace tabs', async ({page}) => {
  await openStory(page, story('default'));
  await expect(root(page).getByRole('heading', {level: 1, name: 'vpn access issue'})).toHaveCount(1);
  await expect(root(page).getByRole('tab')).toHaveCount(4);
});

test('A turn that is not a number and a node the trace does not have are not written back by the next push', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-turn-node'));
  expect(errors).toEqual([]);
  const before = await data(page);
  expect(before.turn).toBe('all');
  expect(before.trace.selectedId).toBe('gsdr');
  expect(await navigations(page)).toEqual([]);
  await tab(page, 'Graph').click();
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  expect((await navigations(page)).at(-1)).toEqual({path: `/records/${ID}`, query: {view: 'graph'}, shallow: true, replace: true});
  expect(await data(page)).toMatchObject({view: 'graph', turn: 'all', trace: {selectedId: 'gsdr'}});
});

test('A node click replaces the URL with the node and does not reload the record', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Execution tree').click();
  await expect.poll(() => navigations(page)).toHaveLength(1);
  // The record object the page holds: a reload replaces it, a URL-only change keeps it.
  await page.evaluate(() => {
    window.__recordBefore = document.querySelector('#storybook-root').firstElementChild.result;
  });
  await root(page).locator('button[data-id="t3"]').click();
  await expect.poll(() => navigations(page)).toHaveLength(2);
  expect((await navigations(page)).at(-1)).toEqual({
    path: `/records/${ID}`,
    query: {view: 'tree', node: 't3'},
    shallow: true,
    replace: true
  });
  const same = await page.evaluate(
    () => document.querySelector('#storybook-root').firstElementChild.result === window.__recordBefore
  );
  expect(same).toBe(true);
  expect((await data(page)).trace.selectedId).toBe('t3');
});

test('Choosing the node already in the URL writes nothing and does not reload', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Execution tree').click();
  await root(page).locator('button[data-id="t3"]').click();
  await expect.poll(() => navigations(page)).toHaveLength(2);
  await page.evaluate(() => {
    window.__recordBefore = document.querySelector('#storybook-root').firstElementChild.result;
  });
  // t3 is the node in the URL already: the same choice writes no entry and keeps the record.
  await root(page).locator('button[data-id="t3"]').click();
  await page.waitForTimeout(300);
  expect(await navigations(page)).toHaveLength(2);
  const same = await page.evaluate(
    () => document.querySelector('#storybook-root').firstElementChild.result === window.__recordBefore
  );
  expect(same).toBe(true);
});

test('InvalidUrl falls back to the turns view without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalid = await data(page);
  expect(invalid.view).toBe('turns');
  expect(invalid.turn).toBe('all');
  expect(await navigations(page)).toEqual([]);

  await openStory(page, story('default'));
  expect(await data(page)).toEqual(invalid);
});

test('Choosing a trace view replaces the history entry with the view', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Execution tree').click();
  await expect(tab(page, 'Execution tree')).toHaveAttribute('aria-selected', 'true');
  expect((await navigations(page)).at(-1)).toEqual({
    path: `/records/${ID}`,
    query: {view: 'tree'},
    shallow: true,
    replace: true
  });
  expect((await data(page)).view).toBe('tree');
});

test('Selecting a node in the tree replaces the history entry with the node', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Execution tree').click();
  await root(page).locator('button[data-id="t3"]').click();
  await expect.poll(() => navigations(page)).toEqual([
    {path: `/records/${ID}`, query: {view: 'tree'}, shallow: true, replace: true},
    {path: `/records/${ID}`, query: {view: 'tree', node: 't3'}, shallow: true, replace: true}
  ]);
  expect((await data(page)).trace.selectedId).toBe('t3');
});

test('An unknown conversation ID shows the lookup message and stays on this record', async ({page}) => {
  await openStory(page, story('default'));
  await lookup(page).fill('nope-123');
  await lookup(page).press('Enter');
  const message = 'No conversation matches nope-123. Check the ID and try again.';
  // The message is the ID field's error (an alert next to the field), not the page's warning.
  await expect(root(page).getByRole('alert').filter({hasText: message})).toBeVisible();
  await expect(root(page).locator('aiux-alert-message', {hasText: 'No conversation matches'})).toHaveCount(0);
  expect(await navigations(page)).toEqual([]);
  expect((await data(page)).lookup).toEqual({error: message});
  expect((await data(page)).alert.message).toBe(
    '1 tool execution failed (GSDR AI search tool, timeout). The failed path is highlighted in the tree and graph.'
  );
  await expect(root(page).getByRole('heading', {name: 'vpn access issue'})).toBeVisible();
});

test('A known conversation ID navigates to its route with a full navigation', async ({page}) => {
  await openStory(page, story('default'));
  await lookup(page).fill(ID);
  await lookup(page).press('Enter');
  await expect.poll(() => navigations(page)).toHaveLength(1);
  expect((await navigations(page))[0]).toEqual({path: `/records/${ID}`, query: {}, shallow: false, replace: false});
});

test('the lookup message clears on the next URL change and the failed-tool warning returns', async ({page}) => {
  await openStory(page, story('default'));
  await lookup(page).fill('nope-123');
  await lookup(page).press('Enter');
  await expect(root(page).getByText('No conversation matches nope-123. Check the ID and try again.', {exact: true})).toBeVisible();
  await tab(page, 'Execution tree').click();
  await expect(tab(page, 'Execution tree')).toHaveAttribute('aria-selected', 'true');
  await expect(root(page).getByText('No conversation matches nope-123', {exact: false})).toHaveCount(0);
  expect((await data(page)).lookup).toBeNull();
  await expect(root(page).getByText('1 tool execution failed (GSDR AI search tool, timeout).', {exact: false})).toBeVisible();
  expect((await data(page)).alert.message).toBe('1 tool execution failed (GSDR AI search tool, timeout). The failed path is highlighted in the tree and graph.');
});

test('Not scored clears the score: Save writes an empty value and disables Save', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const select = root(page).getByLabel('Assessment');
  const save = root(page).getByRole('button', {name: 'Save score'});
  await select.selectOption({label: 'Not scored'});
  await expect(save).toBeEnabled();
  await save.click();
  await expect(save).toBeDisabled();
  await expect(select).toHaveValue('');
  await expect.poll(async () => (await data(page)).score.value).toBe('');
  expect(await navigations(page)).toEqual([]);
});

test('Saving a score answers with the saved value and disables Save', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const select = root(page).getByLabel('Assessment');
  const save = root(page).getByRole('button', {name: 'Save score'});
  await expect(save).toBeDisabled();
  await select.selectOption('helpful');
  await expect(save).toBeEnabled();
  await save.click();
  await expect(save).toBeDisabled();
  await expect.poll(async () => (await data(page)).score.value).toBe('helpful');
  expect((await data(page)).score.status).toEqual({state: 'saved', message: 'Score saved.'});
  await expect(root(page).getByRole('status').filter({hasText: 'Score saved.'})).toBeVisible();
  expect(await navigations(page)).toEqual([]);
});

test('A rejected score save keeps the saved value and shows the error under the form', async ({page}) => {
  await openStory(page, story('deep-linked'));
  // The service refuses a score value outside the rubric. The event is the one the template emits for the selected
  // node (gsdr), dispatched on the template itself, so the answer is for the node the user is on.
  await page.evaluate((tag) => {
    const template = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
    template.dispatchEvent(
      new CustomEvent('dbp-record-detail:score-save', {detail: {id: 'gsdr', score: 'not-a-rubric-value'}})
    );
  }, TEMPLATE);
  await expect(root(page).getByRole('alert').filter({hasText: 'Could not save the score. Try again.'})).toBeVisible();
  const current = await data(page);
  expect(current.score.status).toEqual({state: 'error', message: 'Could not save the score. Try again.'});
  expect(current.score.value).toBe('needs-work');
  expect(await navigations(page)).toEqual([]);
});

test('Choosing a graph turn replaces the URL with the turn; All turns leaves it out', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await root(page).getByRole('radio', {name: 'Turn 1'}).click();
  await expect.poll(() => navigations(page)).toEqual([
    {path: `/records/${ID}`, query: {view: 'graph', node: 'gsdr', turn: '1'}, shallow: true, replace: true}
  ]);
  expect((await data(page)).turn).toBe('0');
  await root(page).getByRole('radio', {name: 'All turns'}).click();
  await expect.poll(() => navigations(page)).toHaveLength(2);
  expect((await navigations(page))[1]).toEqual({
    path: `/records/${ID}`,
    query: {view: 'graph', node: 'gsdr'},
    shallow: true,
    replace: true
  });
  expect((await data(page)).turn).toBe('all');
});

test('Default at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expectNoOverflow(page, TEMPLATE);
  await expect(root(page).getByRole('heading', {name: 'vpn access issue'})).toBeVisible();
});

test('A turn in the URL opens the graph on that turn at first paint', async ({page}) => {
  const {errors} = await openStory(page, story('deep-linked-turn'));
  expect(errors).toEqual([]);
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  // The URL's turn=1 is "Turn 1", which the template's graph value calls '0'.
  await expect(root(page).getByRole('radio', {name: 'Turn 1', checked: true})).toHaveCount(1);
  expect((await data(page)).turn).toBe('0');
  expect(await navigations(page)).toEqual([]);
});

test('View in graph replaces the URL with the turn, then with the view', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'View in graph'}).first().click();
  await expect(tab(page, 'Graph')).toHaveAttribute('aria-selected', 'true');
  // The first turn card is Turn 1: the URL writes its label number, 1, and the turn is written before the view.
  await expect.poll(() => navigations(page)).toEqual([
    {path: `/records/${ID}`, query: {turn: '1'}, shallow: true, replace: true},
    {path: `/records/${ID}`, query: {view: 'graph', turn: '1'}, shallow: true, replace: true}
  ]);
  expect((await data(page)).turn).toBe('0');
});

test('A saved score clears when another node is selected', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await root(page).getByLabel('Assessment').selectOption('helpful');
  await root(page).getByRole('button', {name: 'Save score'}).click();
  await expect(root(page).getByRole('status').filter({hasText: 'Score saved.'})).toBeVisible();
  await root(page).locator('x-2350307-dashboar-dashboard-boilerplate-execution-node', {hasText: 'CES survey'}).first().click();
  await expect(root(page).getByRole('status').filter({hasText: 'Score saved.'})).toHaveCount(0);
  expect((await data(page)).score.status).toEqual({state: 'idle'});
});

test('A second save shows its own answer after the first one cleared', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const select = root(page).getByLabel('Assessment');
  const save = root(page).getByRole('button', {name: 'Save score'});
  await select.selectOption('helpful');
  await save.click();
  await expect(root(page).getByRole('status').filter({hasText: 'Score saved.'})).toBeVisible();
  await select.selectOption('incorrect');
  await save.click();
  await expect.poll(async () => (await data(page)).score.value).toBe('incorrect');
  await expect(root(page).getByRole('status').filter({hasText: 'Score saved.'})).toBeVisible();
  expect((await data(page)).score.status).toEqual({state: 'saved', message: 'Score saved.'});
});
