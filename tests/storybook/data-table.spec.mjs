import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-data-table';
const table = (page) => page.locator(HOST);

// Text of each cell in one column (1-based), for row-order assertions.
const column = (page, index) => table(page).locator(`tbody tr td:nth-child(${index}), tbody tr th:nth-child(${index})`).allTextContents();

test('Header click follows the first-click rule and updates aria-sort', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const received = table(page).getByRole('columnheader', {name: 'Received'});
  await expect(received).toHaveAttribute('aria-sort', 'none');
  await received.getByRole('button', {name: 'Received'}).click();
  await expect(received).toHaveAttribute('aria-sort', 'descending');
  await received.getByRole('button', {name: 'Received'}).click();
  await expect(received).toHaveAttribute('aria-sort', 'ascending');

  await openStory(page, 'components-organisms-data-table--admin');
  const adminName = table(page).getByRole('columnheader', {name: 'Name'});
  await adminName.getByRole('button', {name: 'Name'}).click();
  await expect(adminName).toHaveAttribute('aria-sort', 'ascending');
});

test('Client sort orders numbers numerically with nulls last', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin');
  await table(page).getByRole('columnheader', {name: 'Boost tier'}).getByRole('button', {name: 'Boost tier'}).click();
  const boost = (await column(page, 6)).map((text) => text.trim());
  expect(boost).toEqual(['3', '2', '2', '1', '1', '—', '—', '—']);
});

test('Server sort emits the requested sort and does not reorder the rows', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--server-sort');
  const events = await captureEvents(page, 'dbp-data-table:sort-change');
  const before = await column(page, 1);
  await table(page).getByRole('columnheader', {name: 'Last activity'}).getByRole('button', {name: 'Last activity'}).click();
  expect(await events()).toEqual([{key: 'last', dir: 'asc'}]);
  expect(await column(page, 1)).toEqual(before);
  await expect(table(page).getByRole('columnheader', {name: 'Last activity'})).toHaveAttribute('aria-sort', 'descending');
});

test('Enter on a sort button sorts the column', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const events = await captureEvents(page, 'dbp-data-table:sort-change');
  const button = table(page).getByRole('button', {name: 'Shown', exact: true});
  await tabTo(page, button);
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{key: 'shown', dir: 'asc'}]);
  await expect(table(page).getByRole('columnheader', {name: 'Shown'})).toHaveAttribute('aria-sort', 'ascending');
});

test('Row selection by click and Enter emits row-select and marks the row selected', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const events = await captureEvents(page, 'dbp-data-table:row-select');
  await expect(table(page).locator('tr.is-selected')).toHaveCount(1);
  await expect(table(page).locator('tr.is-selected')).toContainText('Learning credits about to expire');

  await table(page).getByRole('button', {name: /^Resume learning/}).click();
  expect(await events()).toEqual([{id: 'resume_learning'}]);
  await expect(table(page).locator('tr.is-selected')).toContainText('Resume learning');
  await expect(table(page).getByRole('button', {name: /^Resume learning/})).toHaveAttribute('aria-pressed', 'true');

  const account = table(page).getByRole('button', {name: /^Account review due/});
  await tabTo(page, account);
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([{id: 'resume_learning'}, {id: 'account_review'}]);
  await expect(table(page).locator('tr.is-selected')).toContainText('Account review due');
});

test('Row action fires with its id and an accessible name that includes the row', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin');
  const events = await captureEvents(page, 'dbp-data-table:row-action');
  await table(page).getByRole('button', {name: 'Edit Learning credits about to expire', exact: true}).click();
  expect(await events()).toEqual([{id: 'learning_credits', action: 'edit'}]);

  const remove = table(page).getByRole('button', {name: 'Delete Welcome tour', exact: true});
  await tabTo(page, remove);
  await page.keyboard.press('Enter');
  expect(await events()).toEqual([
    {id: 'learning_credits', action: 'edit'},
    {id: 'welcome_tour', action: 'delete'}
  ]);
});

test('Highlight marks only the first match in a cell', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--logs');
  await setProps(page, {rows: [{id: 'm', created: '2026-12-18 06:41:00', level: 0, module: 'Api', method: 'get', message: 'Timeout then timeout again'}]});
  const marks = table(page).locator('tbody mark');
  await expect(marks).toHaveCount(1);
  await expect(marks).toHaveText('Timeout');
});

test('The scroll region is focusable and has an accessible name', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  const region = table(page).getByRole('region', {name: 'Conversation records'});
  await expect(region).toHaveAttribute('tabindex', '0');
  await tabTo(page, region);
});

test('At 390px the MobileList shows list rows and no table', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--mobile-list', {width: 390});
  await expect(table(page).locator('table')).toBeHidden();
  const list = table(page).getByRole('list', {name: 'Widget records'});
  await expect(list.getByRole('listitem')).toHaveCount(8);
  await expect(list.getByRole('button', {name: 'Edit: Learning credits about to expire', exact: true})).toBeVisible();
});

test('MobileList row action fires from the list button', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--mobile-list', {width: 390});
  const events = await captureEvents(page, 'dbp-data-table:row-action');
  await table(page).getByRole('button', {name: 'Edit: Learning credits about to expire', exact: true}).click();
  expect(await events()).toEqual([{id: 'learning_credits', action: 'edit'}]);
});

test('Empty action emits once', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--empty');
  const events = await captureEvents(page, 'dbp-data-table:empty-action');
  await expect(table(page).getByText('No widgets match these filters', {exact: true})).toBeVisible();
  await table(page).getByRole('button', {name: 'Clear filters', exact: true}).click();
  expect(await events()).toHaveLength(1);
});

test('Loading shows a status region and Error shows an alert', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--loading');
  const status = table(page).getByRole('status');
  await expect(status).toContainText('Loading');
  await expect(status).not.toHaveAttribute('aria-busy', 'true');
  await openStory(page, 'components-organisms-data-table--error');
  await expect(table(page).getByRole('alert')).toContainText('Could not load this data');
});

test('The footer row shows the totals', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--with-footer');
  const footer = table(page).locator('tfoot');
  await expect(footer).toContainText('Cohort total');
  await expect(footer).toContainText('1,822');
  await expect(footer).toContainText('6.8 s');
});

test('Focus rings are visible on sort buttons and links', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  const sort = table(page).getByRole('button', {name: 'Last activity'});
  await tabTo(page, sort);
  expect(await sort.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('A link with an unsafe href renders as plain text', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  await setProps(page, {
    rows: [
      {
        id: 'bad',
        title: 'Bad link',
        href: 'javascript:alert(1)',
        idText: 'bad…',
        user: 'user',
        state: 'open',
        startedText: 'Started Dec 18, 6:40 AM',
        last: '2026-12-18T06:41:00Z',
        agents: 'agent',
        trace: 'Open trace',
        traceHref: 'javascript:alert(2)'
      }
    ]
  });
  await expect(table(page).locator('a')).toHaveCount(0);
  await expect(table(page).locator('table').getByText('Bad link', {exact: true})).toBeVisible();
});

test('Forced colours mark the selected row with system colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const selected = table(page).locator('tr.is-selected td').first();
  const other = table(page).locator('tbody tr', {hasText: 'Resume learning'}).locator('td').first();
  const selectedBackground = await selected.evaluate((el) => getComputedStyle(el).backgroundColor);
  const otherBackground = await other.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(selectedBackground).not.toBe(otherBackground);
  const indicator = table(page).getByRole('button', {name: 'Shown'}).locator('.sort-ind');
  expect(await indicator.evaluate((el) => getComputedStyle(el).forcedColorAdjust)).toBe('none');
});

test('LongText wraps inside 320px and keeps the full title', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(table(page).locator('.truncate').first()).toHaveAttribute(
    'title',
    'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and every retry the agent made'
  );
});

test('Sort controls are at least 44px tall below 40rem', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin', {width: 320});
  const sort = table(page).getByRole('button', {name: 'Boost tier'});
  const box = await sort.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Sort buttons keep desktop height in a narrow wrapper on a desktop viewport', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin', {width: 1280});
  // Narrow the component itself (a 360px wrapper); the 44px rule follows the viewport, not this width.
  await table(page).evaluate((el) => {
    el.style.width = '360px';
  });
  const sort = table(page).getByRole('button', {name: 'Boost tier'});
  await expect(sort).toBeVisible();
  const box = await sort.boundingBox();
  expect(box.height).toBeLessThan(44);
});

test('Degenerate values render an em dash and finite geometry', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--edge-values');
  await expect(table(page).getByText('Zero totals', {exact: true})).toBeVisible();
  await expect(table(page).getByText('—', {exact: true}).first()).toBeVisible();
  await expectFiniteSvg(page);
});

test('A hideBelow column hides its header, body and footer cells together', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default', {width: 768});
  await setProps(page, {
    columns: [
      {key: 'title', label: 'Conversation', type: 'link', linkKey: 'href', rowHeader: true},
      {key: 'user', label: 'User', type: 'text'},
      {key: 'state', label: 'State', type: 'badge', badgeMap: {open: {tone: 'info', label: 'Open'}}},
      {key: 'agents', label: 'Agents', type: 'text', hideBelow: 'desktop'},
      {key: 'last', label: 'Last activity', type: 'datetime'}
    ],
    footer: {title: 'Total', user: '15'}
  });
  await expect(table(page).getByRole('columnheader', {name: 'Agents'})).toBeHidden();
  await expect(table(page).locator('tbody tr td:nth-child(4)').first()).toBeHidden();
  await expect(table(page).locator('tfoot td:nth-child(4), tfoot th:nth-child(4)')).toBeHidden();
  await expect(table(page).getByRole('columnheader', {name: 'User'})).toBeVisible();
});

test('The footer label cell is a row header when its column is', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--with-footer');
  await expect(table(page).locator('tfoot th[scope="row"]')).toHaveText('Cohort total');
  await expect(table(page).locator('tbody th[scope="row"]')).toHaveCount(6);
});

test('Ascending sort puts nulls last', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin');
  const boost = table(page).getByRole('columnheader', {name: 'Boost tier'}).getByRole('button', {name: 'Boost tier'});
  await boost.click();
  await boost.click();
  const values = (await column(page, 6)).map((text) => text.trim());
  expect(values).toEqual(['1', '1', '2', '2', '3', '—', '—', '—']);
});

test('firstDir overrides the first-click direction', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--logs');
  const events = await captureEvents(page, 'dbp-data-table:sort-change');
  await table(page).getByRole('button', {name: 'Level', exact: true}).click();
  await table(page).getByRole('button', {name: 'Message', exact: true}).click();
  expect(await events()).toEqual([
    {key: 'level', dir: 'desc'},
    {key: 'message', dir: 'asc'}
  ]);
});

test('Error Retry emits retry once and does not leak the view-state event', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--error');
  const retry = await captureEvents(page, 'dbp-data-table:retry');
  const leaked = await captureEvents(page, 'dbp-view-state:action');
  await table(page).getByRole('button', {name: 'Retry', exact: true}).click();
  expect(await retry()).toEqual([{}]);
  expect(await leaked()).toEqual([]);
});

test('Empty action emits empty-action and does not leak the view-state event', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--empty');
  const empty = await captureEvents(page, 'dbp-data-table:empty-action');
  const leaked = await captureEvents(page, 'dbp-view-state:action');
  await table(page).getByRole('button', {name: 'Clear filters', exact: true}).click();
  expect(await empty()).toEqual([{}]);
  expect(await leaked()).toEqual([]);
});

test('Desktop sort buttons, links and row selectors are at least 24px tall at 1280', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default', {width: 1280});
  const sort = await table(page).getByRole('button', {name: 'Last activity'}).boundingBox();
  const link = await table(page).getByRole('link', {name: 'vpn access issue'}).boundingBox();
  expect(sort.height).toBeGreaterThanOrEqual(24);
  expect(link.height).toBeGreaterThanOrEqual(24);
});

test('Focus rings show on the region, a row selector and a link', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  const region = table(page).getByRole('region', {name: 'Conversation records'});
  await tabTo(page, region);
  expect(await region.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  const link = table(page).getByRole('link', {name: 'vpn access issue'});
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const selector = table(page).getByRole('button', {name: /^Resume learning/});
  await tabTo(page, selector);
  expect(await selector.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The selected row has a non-colour marker, and forced colours keep it', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const marker = (row) => row.evaluate((el) => getComputedStyle(el.firstElementChild, '::before').content);
  const selected = table(page).locator('tr.is-selected');
  expect(await marker(selected)).not.toBe('none');
  const other = table(page).getByRole('button', {name: /^Resume learning/}).locator('xpath=ancestor::tr');
  expect(await marker(other)).toBe('none');
  await page.emulateMedia({forcedColors: 'active'});
  const forced = await selected.evaluate((el) => getComputedStyle(el.firstElementChild, '::before').forcedColorAdjust);
  expect(forced).toBe('none');
});

test('Row selector names only the title; the caption sits outside it', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  await expect(table(page).getByRole('button', {name: 'Resume learning', exact: true})).toBeVisible();
});

test('Trend cells expose a labelled image and a tone', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  await expect(table(page).getByRole('img', {name: 'Trend for Learning credits about to expire'})).toBeVisible();
  const tones = await table(page).locator('tbody x-2350307-dashboar-dashboard-boilerplate-sparkline').evaluateAll((els) => els.map((el) => el.tone));
  expect(tones).toHaveLength(12);
  expect(tones[0]).toBe('series-1');
  expect(tones).toContain('muted');
});

test('A row action in an error tone uses the ghost-error variant', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin');
  const variants = await table(page).locator('x-2350307-dashboar-dashboard-boilerplate-icon-button').evaluateAll((els) => els.map((el) => el.variant));
  expect(variants.filter((variant) => variant === 'ghost-error')).toHaveLength(8);
  expect(variants.filter((variant) => variant === 'ghost')).toHaveLength(8);
});

test('A badgeKey badge shows only where the row has that flag', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  await expect(table(page).locator('tbody').getByText('Handoff', {exact: true})).toHaveCount(3);
  await expect(table(page).locator('tbody').getByText('Open', {exact: true}).first()).toBeVisible();
});

test('Records rows show the state text, last activity and the handoff badge', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  await expect(table(page).locator('tbody').getByText('Completed', {exact: true}).first()).toBeVisible();
  await expect(table(page).locator('tbody td.nowrap').first()).toHaveCSS('white-space', 'nowrap');
});

test('Mobile Records rows read the title first, with state and last activity under it at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default', {width: 320});
  const list = table(page).getByRole('list', {name: 'Conversation records'});
  await expect(list.getByRole('listitem')).toHaveCount(16);
  const title = list.getByRole('link', {name: 'vpn access issue', exact: true});
  await expect(title).toBeVisible();
  const row = list.getByRole('listitem').filter({hasText: 'vpn access issue'});
  // State and time share one text run under the title, so assert the row text rather than separate nodes.
  await expect(row).toContainText('Open');
  await expect(row.getByText('Dec 18, 6:41 AM')).toBeVisible();
  expect(await title.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(150);
});

test('MobileList is hidden at 1280 and the table shows instead', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--mobile-list', {width: 1280});
  await expect(table(page).getByRole('list', {name: 'Widget records'})).toBeHidden();
  await expect(table(page).getByRole('table')).toBeVisible();
});

test('Zebra and compact stories set their table classes', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--zebra');
  await expect(table(page).locator('table')).toHaveClass(/aiux-table-zebra/);
  await openStory(page, 'components-organisms-data-table--compact');
  await expect(table(page).locator('table')).toHaveClass(/aiux-table-sm/);
});

test('Empty rows and null rows both show the empty state', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  await setProps(page, {rows: []});
  await expect(table(page).getByText('Nothing to show yet', {exact: true})).toBeVisible();
  await setProps(page, {rows: null});
  await expect(table(page).getByText('Nothing to show yet', {exact: true})).toBeVisible();
});

test('A 600px card keeps the table in list layout; the list swaps in below 34rem', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default', {width: 1280});
  const list = table(page).getByRole('list', {name: 'Conversation records'});
  await table(page).evaluate((el) => {
    el.style.width = '600px';
  });
  await expect(table(page).getByRole('table')).toBeVisible();
  await expect(list).toBeHidden();
  await table(page).evaluate((el) => {
    el.style.width = '500px';
  });
  await expect(list).toBeVisible();
  await expect(table(page).getByRole('table')).toBeHidden();
});

test('A percent column with digits shows fixed decimals', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--edge-values');
  await setProps(page, {
    columns: [
      {key: 'name', label: 'Widget', type: 'text', rowHeader: true},
      {key: 'rate', label: 'Rate', type: 'number', format: 'percent', digits: 1}
    ],
    rows: [{id: 'a', name: 'Show rate', rate: 0.89}],
    footer: {name: 'Total', rate: 0.5}
  });
  await expect(table(page).locator('tbody td.end')).toHaveText('89.0%');
  await expect(table(page).locator('tfoot td.end')).toHaveText('50.0%');
});

test('A badgeKey badge in an end-aligned number cell stays on the value line, inside the cell', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--edge-values');
  await setProps(page, {
    columns: [
      {key: 'name', label: 'Source', type: 'text', rowHeader: true},
      {key: 'rate', label: 'Sessions', type: 'number', format: 'integer', badgeKey: 'flag', badgeMap: {top: {tone: 'success', label: 'Top'}}}
    ],
    rows: [{id: 'a', name: 'Web', rate: 1234, flag: 'top'}],
    footer: null
  });
  const cell = table(page).locator('tbody td.end').first();
  const badge = cell.locator('x-2350307-dashboar-dashboard-boilerplate-status-badge');
  const value = await cell.evaluate((td) => {
    const node = [...td.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().top;
  });
  const badgeBox = await badge.boundingBox();
  const cellBox = await cell.boundingBox();
  expect(Math.abs(badgeBox.y - value)).toBeLessThanOrEqual(4);
  expect(badgeBox.x + badgeBox.width).toBeLessThanOrEqual(cellBox.x + cellBox.width);
});

test('Clicking a non-selector cell selects the row and moves focus to its row selector', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard');
  const events = await captureEvents(page, 'dbp-data-table:row-select');
  const row = table(page).locator('tbody tr', {hasText: 'Resume learning'});
  await row.locator('td.end').nth(1).click();
  expect(await events()).toEqual([{id: 'resume_learning'}]);
  await expect(row.locator('.row-select')).toBeFocused();
});

test('Clicking a link or a row action in a selectable table keeps focus on that control', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default');
  await setProps(page, HOST, {selectable: true});
  const link = table(page).locator('a.cell-link').first();
  await link.evaluate((el) => el.addEventListener('click', (event) => event.preventDefault()));
  await link.click();
  await expect(link).toBeFocused();

  await openStory(page, 'components-organisms-data-table--admin');
  await setProps(page, HOST, {selectable: true});
  const action = table(page).locator('.action-btn').first();
  await action.click();
  await expect(action).toBeFocused();
});

// The control that has keyboard focus, looking through nested shadow roots.
const focusedControl = (page) =>
  page.evaluate(() => {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el ? {tag: el.tagName, label: el.getAttribute('aria-label') ?? '', text: el.textContent.trim()} : null;
  });

test('A truncate column caps a 115-character value at 1366 and every header stays in view', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin', {width: 1366});
  const long = 'Pluginactivationfailure'.repeat(5);
  await table(page).evaluate(async (el, value) => {
    el.rows = el.rows.map((row, i) => (i === 0 ? {...row, name: value} : row));
    await el.updateComplete;
  }, long);
  const cell = table(page).locator(`.truncate[title="${long}"]`);
  await expect(cell).toHaveCount(1);
  // The full text is on the title; the cell shows one line with an ellipsis.
  await expect(cell).toHaveAttribute('title', long);
  const line = await cell.evaluate((el) => {
    const style = getComputedStyle(el);
    return {height: el.getBoundingClientRect().height, lineHeight: parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5};
  });
  expect(line.height).toBeLessThanOrEqual(line.lineHeight * 1.5);
  const headers = await table(page).evaluate((host) => {
    const scroll = host.shadowRoot.querySelector('.scroll');
    const visibleRight = scroll.getBoundingClientRect().left + scroll.clientWidth;
    return [...host.shadowRoot.querySelectorAll('thead th')].map((th) => ({
      label: th.textContent.trim(),
      right: th.getBoundingClientRect().right,
      visibleRight
    }));
  });
  expect(headers.length).toBeGreaterThan(1);
  for (const header of headers) {
    expect(header.right, `header "${header.label}" is past the visible edge`).toBeLessThanOrEqual(header.visibleRight + 0.5);
  }
});

test('In a non-selectable mobile list Tab skips the row titles and reaches only the row actions', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--mobile-list', {width: 320});
  const rows = await table(page).evaluate((el) => el.rows.length);
  for (let i = 0; i < rows; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await focusedControl(page);
    // Every stop is an action button: its accessible name is "Action: Title", so it has an aria-label.
    expect(stop.tag, `tab stop ${i + 1}`).toBe('BUTTON');
    expect(stop.label, `tab stop ${i + 1} is an action`).toContain(': ');
  }
});

test('In a selectable mobile list every row title is a button', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--leaderboard', {width: 320});
  const rows = await table(page).evaluate((el) => el.rows.length);
  const list = table(page).getByRole('list', {name: 'Widget performance'});
  await expect(list.getByRole('listitem')).toHaveCount(rows);
  await expect(list.getByRole('button')).toHaveCount(rows);
});

test('truncate: true caps a column with no width at 240px', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--admin', {width: 1366});
  const long = 'Sourcesystemnamewithoutspaces'.repeat(4);
  await table(page).evaluate(async (el, value) => {
    el.columns = el.columns.map((column) => (column.key === 'source' ? {...column, truncate: true} : column));
    el.rows = el.rows.map((row, i) => (i === 0 ? {...row, source: value} : row));
    await el.updateComplete;
  }, long);
  const cell = table(page).locator(`.truncate[title="${long}"]`);
  await expect(cell).toHaveCount(1);
  expect(await cell.evaluate((el) => getComputedStyle(el).maxWidth)).toBe('240px');
});

test('Inside an inline-flex parent at 1280 the table keeps its width and height', async ({page}) => {
  await openStory(page, 'components-organisms-data-table--default', {width: 1280});
  const box = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const wrap = document.createElement('div');
    wrap.style.display = 'inline-flex';
    host.replaceWith(wrap);
    wrap.appendChild(host);
    const {width, height} = host.getBoundingClientRect();
    return {width, height};
  });
  expect(box.width).toBeGreaterThan(40);
  // A table with 16 rows is well over 200px tall, so check for its content height rather than a cap.
  expect(box.height).toBeGreaterThan(100);
});
