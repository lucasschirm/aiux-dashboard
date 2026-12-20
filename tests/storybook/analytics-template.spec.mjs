import {expect, test} from '@playwright/test';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';
import {openStory} from './support/story.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-analytics-template';
const PREFIX = 'x-2350307-dashboar-dashboard-boilerplate-';
const STORY = (name) => `components-templates-analytics-template--${name}`;

const template = (page) => page.locator(HOST);
const tab = (page, name) => template(page).getByRole('tab', {name});
// Number of columns in a grid element located by its accessible name.
const columnsOf = (locator) => locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);
// Assigns a new data object with the given fields changed, the way a page reload does.
const setData = (page, patch) =>
  page.evaluate((next) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, ...next};
  }, patch);

test('Default shows five tabs with Overview selected and the flow sections', async ({page}) => {
  await openStory(page, STORY('default'));
  await expect(template(page).getByRole('heading', {level: 1, name: 'Conversation analytics'})).toBeVisible();
  await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'true');
  await expect(template(page).getByRole('tab')).toHaveCount(5);
  await expect(tab(page, 'Agents (6)')).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Flow 2 · Manage my case'})).toBeVisible();
});

test('Keyboard: ArrowRight from Overview selects Agents, shows its panel and emits tab-change', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-analytics:tab-change');
  await tabTo(page, tab(page, 'Overview'));
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Agents (6)')).toHaveAttribute('aria-selected', 'true');
  await expect(template(page).getByRole('heading', {name: 'Agent performance'})).toBeVisible();
  expect(await events()).toEqual([{tab: 'agents'}]);
});

test('Clicking Tools shows the tool notice and table and emits tab-change once', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-analytics:tab-change');
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByText('5,192 tool executions in this cohort')).toBeVisible();
  await expect(template(page).getByRole('table', {name: 'Tool health'})).toBeVisible();
  expect(await events()).toEqual([{tab: 'tools'}]);
});

test('Choosing a case topic shows its panel and emits topic-change once', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-analytics:topic-change');
  await template(page).getByRole('button', {name: /Link instance/}).click();
  await expect(template(page).getByRole('heading', {name: 'Link instance funnel'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Case overview outcomes'})).toBeHidden();
  await template(page).getByRole('button', {name: /Link instance/}).click();
  expect(await events()).toEqual([{topic: 'link'}]);
});

test('Keyboard: Enter on a case topic selects it and shows its panel', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-analytics:topic-change');
  const watch = template(page).getByRole('button', {name: /Watchlist/});
  await tabTo(page, watch);
  await page.keyboard.press('Enter');
  await expect(template(page).getByRole('heading', {name: 'Watchlist funnel'})).toBeVisible();
  expect(await events()).toEqual([{topic: 'watch'}]);
});

test('AgentsTab shows the agents table with the cohort total', async ({page}) => {
  await openStory(page, STORY('agents-tab'));
  const table = template(page).getByRole('table', {name: 'Agent performance'});
  await expect(table).toBeVisible();
  await expect(table.getByRole('row', {name: /MyNow Hub CX Agent/})).toBeVisible();
  await expect(table.getByText('Cohort total')).toBeVisible();
});

test('Agents search narrows the rows by name and updates the status line', async ({page}) => {
  await openStory(page, STORY('agents-tab'));
  const table = template(page).getByRole('table', {name: 'Agent performance'});
  await expect(template(page).getByText(/6 of 6 agents shown/)).toBeVisible();
  await template(page).getByRole('searchbox', {name: 'Search agents'}).fill('Survey');
  await expect(table.getByRole('row', {name: /Survey Agent/})).toBeVisible();
  await expect(table.getByRole('row', {name: /MyNow Hub CX Agent/})).toHaveCount(0);
  await expect(template(page).getByText(/1 of 6 agents shown/)).toBeVisible();
});

test('Agents Show select filters to agents with failed runs', async ({page}) => {
  await openStory(page, STORY('agents-tab'));
  const table = template(page).getByRole('table', {name: 'Agent performance'});
  await template(page).getByRole('combobox', {name: 'Show'}).selectOption('failed');
  await expect(template(page).getByText(/5 of 6 agents shown/)).toBeVisible();
  await expect(table.getByRole('row', {name: /Survey Agent/})).toHaveCount(0);
  await expect(table.getByRole('row', {name: /MyNow Hub CX Agent/})).toBeVisible();
});

test('ToolsTab shows the tool rows and their error text', async ({page}) => {
  await openStory(page, STORY('tools-tab'));
  await expect(template(page).getByRole('row', {name: /GSDR AI search tool/})).toBeVisible();
  await expect(template(page).getByText('Timeout after 5000 ms calling search-host/v2/query')).toBeVisible();
});

test('Tools error-rate badges use the board tones', async ({page}) => {
  await openStory(page, STORY('tools-tab'));
  const gsdr = template(page).getByRole('row', {name: /GSDR AI search tool/});
  await expect(gsdr.getByText('7.4%')).toBeVisible();
  await expect(gsdr.locator(`${PREFIX}status-badge[tone="error"]`)).toHaveCount(1);
});

test('Tools search matches the name or the top error', async ({page}) => {
  await openStory(page, STORY('tools-tab'));
  await template(page).getByRole('searchbox', {name: 'Search tools'}).fill('Timeout');
  await expect(template(page).getByRole('row', {name: /GSDR AI search tool/})).toBeVisible();
  await expect(template(page).getByRole('row', {name: /Watchlist/})).toHaveCount(0);
});

test('Only tools with errors checkbox hides the tools with no errors', async ({page}) => {
  await openStory(page, STORY('tools-tab'));
  await template(page).getByRole('checkbox', {name: 'Only tools with errors'}).check();
  await expect(template(page).getByRole('row', {name: /GSDR AI search tool/})).toBeVisible();
  await expect(template(page).getByRole('row', {name: /Present resolution choice/})).toHaveCount(0);
  await expect(template(page).getByRole('row', {name: /Add to case watchlist/})).toHaveCount(0);
});

test('TopicFunnel shows the accept and reject funnels for the solution topic', async ({page}) => {
  await openStory(page, STORY('topic-funnel'));
  await expect(template(page).getByRole('heading', {name: 'Solution proposed funnels'})).toBeVisible();
  await expect(template(page).getByText('Accept', {exact: true}).first()).toBeVisible();
  await expect(template(page).getByText('Reject', {exact: true}).first()).toBeVisible();
});

test('TopicEmpty shows the empty view and its action emits empty-action once', async ({page}) => {
  await openStory(page, STORY('topic-empty'));
  await expect(template(page).getByText('No conversations for this topic')).toBeVisible();
  const events = await captureEvents(page, 'dbp-analytics:empty-action');
  await template(page).getByRole('button', {name: 'Use last 90 days'}).click();
  expect(await events()).toEqual([{}]);
});

test('Loading keeps the section headings, puts the tiles in loading and drops the sources content', async ({page}) => {
  await openStory(page, STORY('loading'));
  await expect(template(page).getByRole('heading', {name: 'Where answers came from'})).toBeVisible();
  await expect(template(page).locator(`${PREFIX}share-breakdown`)).toHaveCount(0);
  await expect(template(page).getByRole('region', {name: 'Resolve flow metrics'}).locator(`${PREFIX}kpi-tile`)).toHaveCount(5);
  const states = await template(page)
    .getByRole('region', {name: 'Resolve flow metrics'})
    .locator(`${PREFIX}kpi-tile`)
    .evaluateAll((tiles) => tiles.map((tile) => tile.state));
  expect(states).toEqual(['loading', 'loading', 'loading', 'loading', 'loading']);
});

test('Loading shows the Flow 2 topics and topic panel as loading with the heading kept', async ({page}) => {
  await openStory(page, STORY('loading'));
  await expect(template(page).getByRole('heading', {name: 'Flow 2 · Manage my case'})).toBeVisible();
  await expect(template(page).locator(`${PREFIX}toggle-card`)).toHaveCount(0);
  // Sources and Flow 2 are section cards; Engagement and Flow 1 keep their loading tiles.
  await expect(template(page).locator(`${PREFIX}section-card[state="loading"]`)).toHaveCount(2);
});

test('Loading covers the Agents and Tools tabs', async ({page}) => {
  await openStory(page, STORY('loading'));
  await tab(page, 'Agents (6)').click();
  await expect(template(page).getByRole('heading', {name: 'Agent performance'})).toBeVisible();
  await expect(template(page).getByRole('table', {name: 'Agent performance'})).toHaveCount(0);
  await tab(page, 'Tools (7)').click();
  await expect(template(page).getByRole('heading', {name: 'Tool health'})).toBeVisible();
  await expect(template(page).getByRole('table', {name: 'Tool health'})).toHaveCount(0);
});

test('Empty shows an empty view under the Engagement, Flow 1, Flow 2 and sources headings', async ({page}) => {
  await openStory(page, STORY('empty'));
  await expect(template(page).getByRole('heading', {name: 'Engagement'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Flow 2 · Manage my case'})).toBeVisible();
  await expect(template(page).getByRole('heading', {name: 'Where answers came from'})).toBeVisible();
  await expect(template(page).locator(`${PREFIX}section-card[state="empty"]`)).toHaveCount(4);
  await expect(template(page).getByRole('region', {name: 'Resolve flow metrics'}).locator(`${PREFIX}kpi-tile`)).toHaveCount(0);
});

test('Empty hides the sources note with the table', async ({page}) => {
  await openStory(page, STORY('empty'));
  await expect(template(page).getByText(/best: highest resolved rate/)).toHaveCount(0);
  await expect(template(page).getByRole('table', {name: 'Answer sources by outcome'})).toHaveCount(0);
});

test('Error shows the sources error while the engagement and flow 2 still render', async ({page}) => {
  await openStory(page, STORY('error'));
  await expect(template(page).getByText('Could not load this data')).toBeVisible();
  await expect(template(page).getByRole('group', {name: 'Engagement'}).locator(`${PREFIX}kpi-tile`)).toHaveCount(4);
  await expect(template(page).getByRole('heading', {name: 'Flow 2 · Manage my case'})).toBeVisible();
});

test('Retry on the sources error re-emits dbp-analytics:refresh once', async ({page}) => {
  await openStory(page, STORY('error'));
  const events = await captureEvents(page, 'dbp-analytics:refresh');
  await template(page).getByRole('button', {name: 'Retry'}).click();
  expect(await events()).toEqual([{}]);
});

test('LongText wraps at 320 without horizontal overflow', async ({page}) => {
  await openStory(page, STORY('long-text'), {width: 320});
  await expectNoOverflow(page);
});

test('Desktop at 1366 lays out four engagement tiles and five flow tiles', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  expect(await columnsOf(template(page).getByRole('group', {name: 'Engagement'}))).toBe(4);
  expect(await columnsOf(template(page).getByRole('region', {name: 'Resolve flow metrics'}))).toBe(5);
});

test('Tablet at 696 lays out two engagement tiles and three flow tiles', async ({page}) => {
  await openStory(page, STORY('default'), {width: 696});
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  expect(await columnsOf(template(page).getByRole('group', {name: 'Engagement'}))).toBe(2);
  expect(await columnsOf(template(page).getByRole('region', {name: 'Resolve flow metrics'}))).toBe(3);
});

test('Mobile at 390 lays out two engagement tiles and a horizontal flow row without page overflow', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  expect(await columnsOf(template(page).getByRole('group', {name: 'Engagement'}))).toBe(2);
  const flow = template(page).getByRole('region', {name: 'Resolve flow metrics'});
  const overflow = await flow.evaluate((el) => getComputedStyle(el).overflowX);
  expect(overflow).toBe('auto');
  const snap = await flow.evaluate((el) => getComputedStyle(el).scrollSnapType);
  expect(snap).toContain('x mandatory');
  const tiles = flow.locator(`${PREFIX}kpi-tile`);
  const first = await tiles.nth(0).boundingBox();
  const second = await tiles.nth(1).boundingBox();
  expect(Math.abs(first.y - second.y)).toBeLessThan(2);
  expect(second.x).toBeGreaterThan(first.x);
  await expectNoOverflow(page);
});

test('Mobile at 390 scrolls a chosen topic into view in the flow row', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const row = template(page).getByRole('group', {name: 'Case topics'});
  // Dispatch the click without Playwright's own scrolling, so only the template can scroll the row.
  await row.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await template(page).getByRole('button', {name: /Watchlist/}).dispatchEvent('click');
  await expect(template(page).getByRole('heading', {name: 'Watchlist funnel'})).toBeVisible();
  const scrolled = await row.evaluate((el) => el.scrollLeft);
  expect(scrolled).toBeGreaterThan(0);
  const rowBox = await row.boundingBox();
  const cardBox = await template(page).getByRole('button', {name: /Watchlist/}).boundingBox();
  expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width + 1);
});

test('Mobile at 390 gives the Only tools with errors label a 44px row that takes keyboard focus', async ({page}) => {
  await openStory(page, STORY('tools-tab'), {width: 390});
  const label = template(page).locator('label.check');
  const box = await label.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  const checkbox = template(page).getByRole('checkbox', {name: 'Only tools with errors'});
  await tabTo(page, checkbox);
  await expect(checkbox).toBeFocused();
  const outline = await checkbox.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
});

test('Mobile at 390 brings the selected topic card into view on first render', async ({page}) => {
  await openStory(page, STORY('topic-funnel'), {width: 390});
  const row = template(page).getByRole('group', {name: 'Case topics'});
  const card = row.locator('[data-topic="solution"]');
  await expect(card).toBeVisible();
  const rowBox = await row.boundingBox();
  const cardBox = await card.boundingBox();
  expect(cardBox.x).toBeGreaterThanOrEqual(rowBox.x - 1);
  expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width + 1);
});

// Two frames: the template reveals the selected topic in a requestAnimationFrame after each render.
const settle = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const windowScrollY = (page) => page.evaluate(() => window.scrollY);

// Loads the default story at a width, checks the window stays at the top, then sets new data that keeps
// the selected topic. The page must be taller than the viewport, or the check proves nothing.
async function expectWindowStaysAtTop(page, width) {
  await openStory(page, STORY('default'), {width});
  await expect(template(page).getByRole('heading', {name: 'Flow 2 · Manage my case'})).toBeVisible();
  await settle(page);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true);
  expect(await windowScrollY(page)).toBe(0);
  await setProps(page, {
    data: await page.evaluate(() => {
      const next = JSON.parse(JSON.stringify(document.querySelector('#storybook-root').firstElementChild.data));
      next.overview.flow2.topics = next.overview.flow2.topics.map((topic) => ({...topic, count: (topic.count ?? 0) + 1}));
      return next;
    })
  });
  await settle(page);
  expect(await windowScrollY(page)).toBe(0);
}

test('The window does not scroll on load or on new data at 1366', async ({page}) => {
  await expectWindowStaysAtTop(page, 1366);
});

test('The window does not scroll on load or on new data at 390', async ({page}) => {
  await expectWindowStaysAtTop(page, 390);
});

test('New data with the same selected topic leaves the topic row where the user scrolled it', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const row = template(page).getByRole('group', {name: 'Case topics'});
  await expect(row).toBeVisible();
  // Scroll to the end and read back the position: the row snaps, so the value is not necessarily the one set.
  const before = await row.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
    return el.scrollLeft;
  });
  expect(before).toBeGreaterThan(0);
  await setProps(page, {
    data: await page.evaluate(() => {
      const next = JSON.parse(JSON.stringify(document.querySelector('#storybook-root').firstElementChild.data));
      next.overview.flow2.topics = next.overview.flow2.topics.map((topic) => ({...topic, count: (topic.count ?? 0) + 1}));
      return next;
    })
  });
  await settle(page);
  expect(await row.evaluate((el) => el.scrollLeft)).toBe(before);
});

test('Desktop at 1024 lays out the same engagement and flow tiles as 1366', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1024});
  await expect(template(page).getByRole('heading', {name: 'Flow 1 · Resolve an issue'})).toBeVisible();
  expect(await columnsOf(template(page).getByRole('group', {name: 'Engagement'}))).toBe(4);
  expect(await columnsOf(template(page).getByRole('region', {name: 'Resolve flow metrics'}))).toBe(5);
});

test('Refresh in the filter bar re-emits dbp-analytics:refresh once and keeps focus on the button', async ({page}) => {
  await openStory(page, STORY('default'));
  const events = await captureEvents(page, 'dbp-analytics:refresh');
  const refresh = template(page).getByRole('button', {name: 'Refresh', exact: true});
  await tabTo(page, refresh);
  await page.keyboard.press('Enter');
  await expect(refresh).toBeFocused();
  expect(await events()).toEqual([{}]);
});

test('At 1366 the Filters button and the inline panel are hidden, and the bar shows its own select', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  await expect(template(page).getByRole('button', {name: /^Filters/})).toBeHidden();
  await expect(template(page).locator('.filter-panel')).toBeHidden();
  await expect(template(page).getByRole('combobox', {name: 'Users'})).toBeVisible();
});

test('At 390 the Filters button opens the inline panel and aria-expanded flips between false and true', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const toggle = template(page).getByRole('button', {name: /^Filters/});
  const users = template(page).getByRole('combobox', {name: 'Users'});
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(users).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(users).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(users).toBeHidden();
});

test('At 390 the panel select emits the same filter-change detail as the desktop bar', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  const events = await captureEvents(page, 'dbp-analytics:filter-change');
  await template(page).getByRole('button', {name: /^Filters/}).click();
  await template(page).getByRole('combobox', {name: 'Users'}).selectOption('internal');
  expect(await events()).toEqual([{id: 'cohort', value: 'internal'}]);
});

test('The host has no container type; the inner root is the size container', async ({page}) => {
  await openStory(page, STORY('default'), {width: 1366});
  const types = await template(page).evaluate((el) => ({
    host: getComputedStyle(el).containerType,
    root: getComputedStyle(el.shadowRoot.querySelector('.page-root')).containerType
  }));
  expect(types).toEqual({host: 'normal', root: 'inline-size'});
});

// Sets filters.compare on the story's data, as the host would after a change.
async function hostCompare(page, compare) {
  await setProps(page, {
    data: await page.evaluate((value) => {
      const next = JSON.parse(JSON.stringify(document.querySelector('#storybook-root').firstElementChild.data));
      next.filters.compare = value;
      return next;
    }, compare)
  });
}

test('At 390 the compare switch is absent while compare is null, and a click emits {compare} once the host sets it', async ({page}) => {
  await openStory(page, STORY('default'), {width: 390});
  await template(page).getByRole('button', {name: /^Filters/}).click();
  await expect(template(page).getByRole('switch', {name: 'Compare to previous period'})).toHaveCount(0);
  await expect(template(page).locator('.panel-switch')).toHaveCount(0);
  await hostCompare(page, true);
  const compare = template(page).getByRole('switch', {name: 'Compare to previous period'});
  await expect(compare).toBeChecked();
  const events = await captureEvents(page, 'dbp-analytics:filter-change');
  await compare.click();
  expect(await events()).toEqual([{compare: false}]);
  // The host did not update, so the switch resyncs to its value (true) with aria-checked matching.
  await expect(compare).toBeChecked();
  expect(await compare.evaluate((el) => el.checked === (el.getAttribute('aria-checked') === 'true'))).toBe(true);
});

test('A new tab from the page replaces the user\'s choice', async ({page}) => {
  await openStory(page, STORY('default'));
  await tab(page, 'Tools (7)').click();
  await expect(tab(page, 'Tools (7)')).toHaveAttribute('aria-selected', 'true');
  const events = await captureEvents(page, 'dbp-analytics:tab-change');
  // The page moves to Agents (activeTab was overview): the page's tab replaces the user's Tools choice.
  await setData(page, {activeTab: 'agents'});
  await expect(tab(page, 'Agents (6)')).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 'Tools (7)')).toHaveAttribute('aria-selected', 'false');
  await expect(template(page).getByRole('heading', {name: 'Agent performance'})).toBeVisible();
  expect(await events()).toEqual([]);
});

test('Re-sending the same tab from the page keeps the user\'s choice', async ({page}) => {
  await openStory(page, STORY('default'));
  await tab(page, 'Tools (7)').click();
  await expect(tab(page, 'Tools (7)')).toHaveAttribute('aria-selected', 'true');
  // A reload re-sends the page's value (overview, unchanged): the user's Tools choice stays.
  await setData(page, {activeTab: 'overview'});
  await expect(tab(page, 'Tools (7)')).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 'Overview')).toHaveAttribute('aria-selected', 'false');
  await expect(template(page).getByRole('table', {name: 'Tool health'})).toBeVisible();
});

test('A cohort of one agent reads its status line in the singular, with both counts formatted', async ({page}) => {
  await openStory(page, STORY('agents-tab'));
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, agents: {...el.data.agents, rows: el.data.agents.rows.slice(0, 1)}};
  });
  await expect(template(page).getByText('1 of 1 agent shown; cohort totals don’t change.', {exact: true})).toBeVisible();
});

test('More than one agent keeps the plural status line', async ({page}) => {
  await openStory(page, STORY('agents-tab'));
  await expect(template(page).getByText('6 of 6 agents shown; cohort totals don’t change.', {exact: true})).toBeVisible();
});
