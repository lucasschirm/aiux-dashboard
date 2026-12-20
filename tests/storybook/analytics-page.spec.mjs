import {expect, test} from '@playwright/test';
import {expectNoOverflow, tabTo} from './support/components.mjs';
import {openStory} from './support/story.mjs';
import {navigations, templateData} from './support/pages.mjs';

const PAGE = 'x-2350307-dashboar-dashboard-boilerplate-analytics-page';
const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-analytics-template';
const story = (name) => `pages-analytics--${name}`;
const BASE_PATH = '/aiux/dashboard-boilerplate';
const template = (page) => page.locator(TEMPLATE);
// Dispatches the filter bar's range change, as its date range picker does when a range is applied.
const dispatchRange = (page, range) =>
  page.evaluate(
    ({tag, detail}) => {
      const host = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
      const bar = host.shadowRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-filter-bar');
      bar.dispatchEvent(new CustomEvent('dbp-filter-bar:change', {detail: {range: detail}, bubbles: true, composed: true}));
    },
    {tag: TEMPLATE, detail: range}
  );
const tab = (page, name) => template(page).getByRole('tab', {name});
const data = (page) => templateData(page, TEMPLATE);

test('Default renders the template with the default state and sets the document title', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Analytics');
  await expect(template(page).getByRole('heading', {level: 1, name: 'Conversation analytics'})).toBeVisible();
  await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true');
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  expect(await navigations(page)).toEqual([]);
});

test('DeepLinked restores the URL state on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(tab(page, 'Agents (6)')).toHaveAttribute('aria-selected', 'true');
  await expect(template(page).getByRole('heading', {name: 'Agent performance'})).toBeVisible();
  await expect(template(page).getByRole('combobox', {name: 'Users'})).toHaveValue('external');
  expect((await data(page)).filters.selects[0].value).toBe('external');
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  await openStory(page, story('default'));
  const defaults = await data(page);

  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  expect(await data(page)).toEqual(defaults);
  await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true');
  expect(await navigations(page)).toEqual([]);
});

test('An invalid range is not written back by a later URL change', async ({page}) => {
  await openStory(page, story('invalid-url'));
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByRole('table', {name: 'Tool health'})).toBeVisible();
  // The range 'x' reads as the default, so the recorded query carries only the tab.
  expect((await navigations(page)).at(-1)).toEqual({path: '/analytics', query: {tab: 'tools'}, shallow: true, replace: true});
});

test('Empty shows the empty views and the reset action restores results and clears the query', async ({page}) => {
  await openStory(page, story('empty'));
  await expect(template(page).getByText('No conversations for this topic')).toBeVisible();
  await expect(template(page).getByText('Users active in chat')).toBeHidden();
  await expect(tab(page, 'Agents (0)')).toHaveAttribute('aria-selected', 'false');

  await template(page).getByRole('button', {name: 'Reset period and users'}).click();
  await expect(template(page).getByText('Users active in chat')).toBeVisible();
  await expect(template(page).getByRole('combobox', {name: 'Users'})).toHaveValue('all');
  await expect(tab(page, 'Agents (6)')).toBeVisible();
  // The cleared range and cohort are the defaults, so the query is empty and the entry is pushed.
  expect(await navigations(page)).toEqual([{path: '/analytics', query: {}, shallow: true, replace: false}]);
});

test('Switching to the Tools tab records the tab in the URL with replace', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByRole('table', {name: 'Tool health'})).toBeVisible();
  const recorded = await navigations(page);
  expect(recorded.at(-1)).toEqual({path: '/analytics', query: {tab: 'tools'}, shallow: true, replace: true});
});

test('Keyboard: ArrowRight from Overview selects Agents and records the tab with replace', async ({page}) => {
  await openStory(page, story('default'));
  await tabTo(page, tab(page, 'Overview'));
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Agents (6)')).toHaveAttribute('aria-selected', 'true');
  expect((await navigations(page)).at(-1)).toEqual({path: '/analytics', query: {tab: 'agents'}, shallow: true, replace: true});
});

test('Changing the users select records users in the URL as a history entry', async ({page}) => {
  await openStory(page, story('default'));
  await template(page).getByRole('combobox', {name: 'Users'}).selectOption('internal');
  await expect(template(page).getByText('Users active in chat')).toBeVisible();
  expect(await navigations(page)).toEqual([
    {path: '/analytics', query: {users: 'internal'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).filters.appliedCount).toBe(1);
});

test('Choosing the users value already in the URL writes no history entry', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await template(page).getByRole('combobox', {name: 'Users'}).selectOption('external');
  expect(await navigations(page)).toEqual([]);
});

test('A case topic change is local to the template and records nothing', async ({page}) => {
  await openStory(page, story('default'));
  await template(page).getByRole('button', {name: /Link instance/}).click();
  await expect(template(page).getByRole('heading', {name: 'Link instance funnel'})).toBeVisible();
  expect(await navigations(page)).toEqual([]);
});

test('Refresh reloads the same state without writing the URL', async ({page}) => {
  await openStory(page, story('deep-linked'));
  // The page replaces the template's data object with each new result, so an identity change proves a reload.
  await page.evaluate((tag) => {
    const el = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
    window.__dataBeforeRefresh = el.data;
  }, TEMPLATE);
  await template(page).getByRole('button', {name: 'Refresh'}).click();
  await page.waitForFunction(
    (tag) => {
      const el = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
      return el.data !== window.__dataBeforeRefresh;
    },
    TEMPLATE
  );
  await expect(template(page).getByRole('heading', {name: 'Agent performance'})).toBeVisible();
  expect((await data(page)).agents.rows.length).toBe(6);
  expect(await navigations(page)).toEqual([]);
});

test('A preset date range from the filter bar records the range param', async ({page}) => {
  await openStory(page, story('default'));
  await dispatchRange(page, {start: '2026-12-12', end: '2026-12-18', dynamicTimeRange: 'last-7'});
  await expect(template(page).getByText('Applied period (UTC): 2026-12-12 00:00 to 2026-12-19 00:00 (end exclusive)')).toBeVisible();
  expect(await navigations(page)).toEqual([
    {path: '/analytics', query: {range: 'last-7'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).filters.range).toEqual({start: '2026-12-12', end: '2026-12-18', dynamicTimeRange: 'last-7'});
});

test('A custom date span from the filter bar records the span as the range param', async ({page}) => {
  await openStory(page, story('default'));
  await dispatchRange(page, {start: '2026-12-01', end: '2026-12-10', dynamicTimeRange: ''});
  await expect(template(page).getByText('Applied period (UTC): 2026-12-01 00:00 to 2026-12-11 00:00 (end exclusive)')).toBeVisible();
  expect(await navigations(page)).toEqual([
    {path: '/analytics', query: {range: '2026-12-01..2026-12-10'}, shallow: true, replace: false}
  ]);
  expect((await data(page)).filters.range).toEqual({start: '2026-12-01', end: '2026-12-10', dynamicTimeRange: ''});
});

test('Placeholder CTAs link to Records and Admin under the base path', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Conversations').click();
  await expect(template(page).getByRole('link', {name: 'Open Records'})).toHaveAttribute('href', `${BASE_PATH}/records`);
  await tab(page, 'Quality').click();
  await expect(template(page).getByRole('link', {name: 'See the CRUD pattern'})).toHaveAttribute('href', `${BASE_PATH}/admin`);
});

test('The tools search has its own placeholder', async ({page}) => {
  await openStory(page, story('default'));
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByRole('searchbox', {name: 'Search tools'})).toHaveAttribute('placeholder', 'Search tools or errors');
});

test('The data quality badge shows the notice count', async ({page}) => {
  await openStory(page, story('default'));
  await expect(template(page).getByText('Data quality: 2 notices', {exact: true})).toBeVisible();
});

test('The page host is transparent and its only child is the template', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page.locator(PAGE)).toHaveCSS('display', 'contents');
  const children = await page.evaluate(
    (tag) => [...document.querySelector(tag).shadowRoot.children].map((el) => el.localName),
    PAGE
  );
  expect(children).toEqual([TEMPLATE]);
});

test('Narrow at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expect(template(page).getByRole('heading', {level: 1, name: 'Conversation analytics'})).toBeVisible();
  await expectNoOverflow(page);
});

test('Switching a tab keeps the loaded result: the tab is not a data key, so no reload', async ({page}) => {
  await openStory(page, story('default'));
  await expect(tab(page, 'Tools (7)')).toBeVisible();
  await page.evaluate(() => {
    window.__loadedBefore = document.querySelector('#storybook-root').firstElementChild.result;
  });
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByRole('table', {name: 'Tool health'})).toBeVisible();
  expect(await navigations(page)).toEqual([
    {path: '/analytics', query: {tab: 'tools'}, shallow: true, replace: true}
  ]);
  expect(await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result === window.__loadedBefore)).toBe(true);
});

test('Changing the users cohort still reloads: the loaded result is replaced', async ({page}) => {
  await openStory(page, story('default'));
  await expect(tab(page, 'Tools (7)')).toBeVisible();
  await page.evaluate(() => {
    window.__loadedBefore = document.querySelector('#storybook-root').firstElementChild.result;
  });
  await template(page).getByRole('combobox', {name: 'Users'}).selectOption('internal');
  await expect.poll(() => page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result === window.__loadedBefore)).toBe(false);
});

test('Counts of one read in the singular: notices, the users subs, distinct conversations and tool executions', async ({page}) => {
  await openStory(page, story('default'));
  await expect(template(page).getByText('Users active in chat')).toBeVisible();
  // Sets the loaded result's counts to one; the page renders from its result, as it does after a reload.
  const names = await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    const r = el.result;
    el.result = {
      ...r,
      overview: {...r.overview, notices: 1, flowUsers: 1},
      agents: {...r.agents, distinct: 1},
      tools: {...r.tools, executions: 1}
    };
    return {flow1: r.overview.flowAgents.flow1, answered: r.overview.questions.answered};
  });
  await expect(template(page).getByText('Data quality: 1 notice', {exact: true})).toBeVisible();
  await expect(template(page).getByText(`${names.flow1} · 1 user`, {exact: true})).toBeVisible();
  await expect(template(page).getByText(`${names.answered} answered · 1 user`, {exact: true})).toBeVisible();
  // Tab changes write the URL without a reload, so the counts set above stay on screen.
  await tab(page, 'Agents (6)').click();
  await expect(template(page).getByText('1 distinct conversation. Agent counts overlap and must not be summed.', {exact: true})).toBeVisible();
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByText('1 tool execution in this cohort', {exact: true})).toBeVisible();
});
