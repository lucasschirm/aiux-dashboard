import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-logs-template';
const root = (page) => page.locator(HOST);
const DEFAULT = 'components-templates-logs-template--default';

// Distinct x positions of a set of boxes: the number of columns in one grid row.
async function columnCount(locator) {
  const boxes = await locator.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
  return new Set(boxes.map((box) => Math.round(box.x))).size;
}

const levelCards = (page) => root(page).getByRole('button', {name: /^(Debug|Information|Warning|Error)\b/});
const telemetryTiles = (page) => root(page).locator('x-2350307-dashboar-dashboard-boilerplate-kpi-tile');

test('Pressing a level selects it and emits the level', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-logs:level-change');
  const warning = root(page).getByRole('button', {name: /^Warning/});
  await warning.click();
  expect(await events()).toEqual([{level: 'Warning'}]);
  await expect(warning).toHaveAttribute('aria-pressed', 'true');
});

test('Pressing the active level again clears the selection', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--level-selected');
  const events = await captureEvents(page, 'dbp-logs:level-change');
  const warning = root(page).getByRole('button', {name: /^Warning/});
  await expect(warning).toHaveAttribute('aria-pressed', 'true');
  await warning.click();
  expect(await events()).toEqual([{level: null}]);
  await expect(warning).toHaveAttribute('aria-pressed', 'false');
});

test('Search waits 400 ms after typing before it emits', async ({page}) => {
  await openStory(page, DEFAULT);
  await page.clock.install();
  await page.clock.pauseAt(new Date('2027-01-01T10:00:00Z'));
  const events = await captureEvents(page, 'dbp-logs:search');
  const search = root(page).getByRole('searchbox', {name: 'Filter messages'});
  await search.fill('timeout');
  await page.clock.runFor(399);
  expect(await events()).toEqual([]);
  await page.clock.runFor(2);
  expect(await events()).toEqual([{query: 'timeout'}]);
});

test('Clear filters clears the level and the search text', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--searching');
  const levelEvents = await captureEvents(page, 'dbp-logs:level-change');
  const searchEvents = await captureEvents(page, 'dbp-logs:search');
  await root(page).getByRole('button', {name: 'Clear filters'}).click();
  expect(await searchEvents()).toEqual([{query: ''}]);
  expect(await levelEvents()).toEqual([]);
});

test('Clear filters moves focus to the search box, which now holds no text', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--searching');
  const search = root(page).getByRole('searchbox', {name: 'Filter messages'});
  const clear = root(page).getByRole('button', {name: 'Clear filters'});
  await clear.focus();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
});

test('The empty table Clear filters action moves focus to the search box too', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--no-results');
  const search = root(page).getByRole('searchbox', {name: 'Filter messages'});
  // The empty table's action is the last Clear filters button (the toolbar's comes first).
  const action = root(page).getByRole('button', {name: 'Clear filters'}).last();
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
});

test('Sort change emits the column and direction, then flips on repeat', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-logs:sort-change');
  const message = root(page).getByRole('button', {name: 'Message', exact: true});
  await message.click();
  expect(await events()).toEqual([{key: 'message', dir: 'asc'}]);
  await message.click();
  expect(await events()).toEqual([{key: 'message', dir: 'asc'}, {key: 'message', dir: 'desc'}]);
});

test('Next page emits the new page', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-logs:page-change');
  await root(page).getByRole('button', {name: 'Next page'}).click();
  expect(await events()).toEqual([{page: 2}]);
});

test('Refresh emits refresh', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-logs:refresh');
  await root(page).getByRole('button', {name: 'Refresh', exact: true}).click();
  expect(await events()).toEqual([{}]);
});

test('No results shows the empty state with a clear action', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--no-results');
  await expect(root(page).getByText('No log messages', {exact: true})).toBeVisible();
  await expect(root(page).getByRole('button', {name: 'Clear filters'}).first()).toBeVisible();
});

test('Desktop at 1366: four level cards, with telemetry side by side at its right', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1366});
  expect(await columnCount(levelCards(page))).toBe(4);
  expect(await columnCount(telemetryTiles(page))).toBe(1);
  const levelRight = await levelCards(page).evaluateAll((els) =>
    Math.max(...els.map((el) => el.getBoundingClientRect().right))
  );
  const telemetryLeft = await telemetryTiles(page).first().evaluate((el) => el.getBoundingClientRect().left);
  expect(telemetryLeft).toBeGreaterThan(levelRight);
});

test('Mobile list shows the level badge on the first row', async ({page}) => {
  await openStory(page, DEFAULT, {width: 390});
  await expect(root(page).getByRole('listitem').first().getByText('Information', {exact: true})).toBeVisible();
});

test('Long text keeps the Message column inside the table at 1366', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--long-text', {width: 1366});
  const region = await root(page).getByRole('region', {name: 'Application log messages'}).boundingBox();
  const message = await root(page).getByRole('columnheader', {name: /^Message/}).boundingBox();
  expect(message.x + message.width).toBeLessThanOrEqual(region.x + region.width + 1);
});

test('The count is hidden while loading and on error', async ({page}) => {
  for (const id of ['components-templates-logs-template--loading', 'components-templates-logs-template--error']) {
    await openStory(page, id);
    await expect(root(page).getByText(/^[\d,]+ messages?$|matching on this page$/)).toHaveCount(0);
  }
  await openStory(page, DEFAULT);
  await expect(root(page).getByText(/^[\d,]+ messages$/)).toHaveCount(1);
});

test('A single message reads "1 message" in the count', async ({page}) => {
  await openStory(page, DEFAULT);
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, table: {...element.data.table, total: 1}};
  });
  await expect(root(page).getByText('1 message', {exact: true})).toHaveCount(1);
});

test('Clear filters also clears the selected level', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--level-selected');
  const events = await captureEvents(page, 'dbp-logs:level-change');
  const warning = root(page).getByRole('button', {name: /^Warning/});
  await root(page).getByRole('button', {name: 'Clear filters'}).click();
  expect(await events()).toEqual([{level: null}]);
  await expect(warning).toHaveAttribute('aria-pressed', 'false');
});

test('Tablet at 696: four level cards and two telemetry tiles per row', async ({page}) => {
  await openStory(page, DEFAULT, {width: 696});
  expect(await columnCount(levelCards(page))).toBe(4);
  expect(await columnCount(telemetryTiles(page))).toBe(2);
});

test('Mobile at 390: two level cards and one telemetry tile per row', async ({page}) => {
  await openStory(page, DEFAULT, {width: 390});
  expect(await columnCount(levelCards(page))).toBe(2);
  expect(await columnCount(telemetryTiles(page))).toBe(1);
});

test('No horizontal overflow at 390 with long text', async ({page}) => {
  await openStory(page, 'components-templates-logs-template--long-text', {width: 390});
  await expectNoOverflow(page);
});

test('The level and telemetry headings take their period and cache age from the data', async ({page}) => {
  await openStory(page, DEFAULT);
  await expect(root(page).getByRole('heading', {name: 'Levels · today', exact: true})).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'Telemetry · cached 10 min', exact: true})).toBeVisible();
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, levels: {...el.data.levels, period: 'this week'}, telemetry: {...el.data.telemetry, cacheMinutes: 5}};
  });
  await expect(root(page).getByRole('heading', {name: 'Levels · this week', exact: true})).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'Telemetry · cached 5 min', exact: true})).toBeVisible();
});

test('The headings drop the data part when the data gives none', async ({page}) => {
  await openStory(page, DEFAULT);
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, levels: {...el.data.levels, period: ''}, telemetry: {...el.data.telemetry, cacheMinutes: null}};
  });
  await expect(root(page).getByRole('heading', {name: 'Levels', exact: true})).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'Telemetry', exact: true})).toBeVisible();
});

test('The size container is an inner wrapper and the host stays a plain block', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1024});
  const types = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return {
      host: getComputedStyle(host).containerType,
      root: getComputedStyle(host.shadowRoot.querySelector('.root')).containerType
    };
  });
  expect(types).toEqual({host: 'normal', root: 'inline-size'});
  // Inside an inline-block wrapper the host must not collapse: the 20rem intrinsic size keeps it at 320px or more.
  const wrapped = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const wrap = document.createElement('div');
    wrap.style.display = 'inline-block';
    host.parentNode.insertBefore(wrap, host);
    wrap.appendChild(host);
    return wrap.getBoundingClientRect().width;
  });
  expect(wrapped).toBeGreaterThanOrEqual(320);
});
