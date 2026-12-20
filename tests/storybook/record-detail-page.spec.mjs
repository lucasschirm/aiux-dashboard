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
  await expect(root(page).getByText('No conversation has the ID nope.', {exact: true}).first()).toBeVisible();
  const back = root(page).getByRole('link', {name: 'Back to results'});
  await expect(back).toHaveAttribute('href', `${BASE_PATH}/records`);
  const current = await data(page);
  expect(current.summary.state).toBe('empty');
  expect(current.turns.items).toEqual([]);
  expect(current.trace.nodes).toEqual([]);
});

test('InvalidUrl falls back to the turns view without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalid = await data(page);
  expect(invalid.view).toBe('turns');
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
  await expect(root(page).getByText('No conversation matches nope-123. Check the ID and try again.', {exact: true})).toBeVisible();
  expect(await navigations(page)).toEqual([]);
  expect((await data(page)).alert.message).toBe('No conversation matches nope-123. Check the ID and try again.');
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
  expect(await navigations(page)).toEqual([]);
});

test('Default at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expectNoOverflow(page, TEMPLATE);
  await expect(root(page).getByRole('heading', {name: 'vpn access issue'})).toBeVisible();
});
