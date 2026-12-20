import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-records-template';
const page$ = (page) => page.locator(HOST);
const cards = (page) => page.locator(`${HOST} ul.cards`);

// Number of tracks in the computed grid-template-columns of the first match.
async function columnCount(page, selector) {
  return page.evaluate((sel) => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const el = host.shadowRoot.querySelector(sel);
    return getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
  }, selector);
}

test('Enter in the User field applies the draft values', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const events = await captureEvents(page, 'dbp-records:apply');
  await page$(page).getByLabel('User', {exact: true}).first().fill('lucas.s');
  await page.keyboard.press('Enter');
  await expect.poll(events).toEqual([
    {values: {id: '', user: 'lucas.s', agent: '', state: '', timeframe: ''}, source: 'apply'}
  ]);
});

test('The debounced mobile search forwards source search, once after the debounce', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 390});
  const events = await captureEvents(page, 'dbp-records:apply');
  const search = page$(page).getByRole('searchbox', {name: 'User'});
  await search.fill('lucas');
  await expect.poll(events).toEqual([
    {values: {id: '', user: 'lucas', agent: '', state: '', timeframe: ''}, source: 'search'}
  ]);
});

test('Removing an applied filter chip applies the others unchanged', async ({page}) => {
  await openStory(page, 'components-templates-records-template--filtered');
  const events = await captureEvents(page, 'dbp-records:apply');
  await page$(page).getByRole('button', {name: /Remove filter State/}).click();
  await expect.poll(events).toEqual([
    {values: {id: '', user: '', agent: '', state: '', timeframe: '7'}, source: 'apply'}
  ]);
});

test('Each applied chip shows its label with non-zero width', async ({page}) => {
  await openStory(page, 'components-templates-records-template--filtered', {width: 1366});
  for (const label of ['State: Faulted', 'Last 7 days']) {
    const chip = page$(page).locator('x-2350307-dashboar-dashboard-boilerplate-applied-filters').getByText(label, {exact: true});
    await expect(chip).toBeVisible();
    const box = await chip.boundingBox();
    expect(box.width).toBeGreaterThan(0);
  }
});

test('Choosing a saved view emits its id and marks it current', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const events = await captureEvents(page, 'dbp-records:view-select');
  await page$(page).getByRole('button', {name: /View:/}).click();
  await page.getByRole('menuitemradio', {name: /Faulted this week/}).click();
  await expect.poll(events).toEqual([{id: 'faulted'}]);
  await expect(page$(page).getByRole('button', {name: /View:/})).toContainText('Faulted this week');
});

test('Applying a filter after a saved view shows the custom label', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  await page$(page).getByRole('button', {name: /View:/}).click();
  await page.getByRole('menuitemradio', {name: /Faulted this week/}).click();
  await expect(page$(page).getByRole('button', {name: /View:/})).toContainText('Faulted this week');
  await page$(page).getByLabel('User', {exact: true}).first().fill('lucas.s');
  await page.keyboard.press('Enter');
  await expect(page$(page).getByRole('button', {name: /View:/})).toContainText('Custom (unsaved)');
});

test('Save current filters emits view-save', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const events = await captureEvents(page, 'dbp-records:view-save');
  await page$(page).getByRole('button', {name: /View:/}).click();
  await page.getByRole('menuitem', {name: /Save current filters as view/}).click();
  await expect.poll(events).toEqual([{}]);
});

test('Next page emits the next page number with the page size', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const events = await captureEvents(page, 'dbp-records:page-change');
  await page$(page).getByRole('button', {name: 'Next page'}).click();
  await expect.poll(events).toEqual([{page: 2, pageSize: 50}]);
});

test('Changing the page size emits page 1 with the new size', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const events = await captureEvents(page, 'dbp-records:page-change');
  await page$(page).getByRole('combobox', {name: /rows per page/i}).selectOption('100');
  await expect.poll(events).toEqual([{page: 1, pageSize: 100}]);
});

test('Choosing Cards emits the density and shows the card grid', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 1366});
  const events = await captureEvents(page, 'dbp-records:density-change');
  await page$(page).getByRole('button', {name: 'Cards', exact: true}).click();
  await expect.poll(events).toEqual([{density: 'cards'}]);
  await expect(cards(page)).toBeVisible();
});

test('Keyboard Enter on the Compact density emits its value', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 1366});
  const events = await captureEvents(page, 'dbp-records:density-change');
  const compact = page$(page).getByRole('button', {name: 'Compact', exact: true});
  await tabTo(page, compact);
  await page.keyboard.press('Enter');
  await expect.poll(events).toEqual([{density: 'compact'}]);
});

test('Cards are a labelled list of links with safe hrefs', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 1366});
  await expect(cards(page)).toHaveAttribute('role', 'list');
  const first = page$(page).locator('ul.cards a').first();
  await expect(first).toHaveAttribute('href', /#records\//);
  await expect(first).toHaveAccessibleName(/vpn access issue/);
});

test('An unsafe card href renders no link target', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 1366});
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, results: {...el.data.results, rows: [{...el.data.results.rows[0], href: 'javascript:alert(1)'}]}};
  });
  await expect(page$(page).locator('ul.cards a').first()).not.toHaveAttribute('href', /javascript:/);
});

test('Tab reaches a card and its focus ring is visible', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 1366});
  const first = page$(page).locator('ul.cards a').first();
  await tabTo(page, first);
  await expect(first).toBeFocused();
  expect(await first.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Cards grid has 3 columns at desktop 1366', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 1366});
  expect(await columnCount(page, 'ul.cards')).toBe(3);
});

test('Cards grid has 2 columns at tablet 696', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 696});
  expect(await columnCount(page, 'ul.cards')).toBe(2);
});

test('Below 40rem the table shows even in cards density', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 390});
  await expect(cards(page)).toBeHidden();
  await expect(page.locator(`${HOST} x-2350307-dashboar-dashboard-boilerplate-record-list`).first()).toBeVisible();
});

test('The density control is hidden below 40rem', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 390});
  await expect(page$(page).getByRole('group', {name: 'Density'})).toBeHidden();
});

test('Below 40rem the table swaps to record rows', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 390});
  await expect(page.locator(`${HOST} x-2350307-dashboar-dashboard-boilerplate-record-list`).first()).toBeVisible();
  await expect(page.locator(`${HOST} table`)).toBeHidden();
});

test('At 1024 the Actions column sits inside the table width', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 1024});
  const actions = page$(page).getByRole('columnheader', {name: 'Actions'});
  await expect(actions).toBeVisible();
  const box = await actions.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(1024 - 32);
});

test('At 696 Actions and Last activity fit the table region', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 696});
  const fit = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const table = host.shadowRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-data-table');
    const region = table.shadowRoot.querySelector('.scroll');
    const headers = [...table.shadowRoot.querySelectorAll('thead th')];
    const index = headers.findIndex((th) => th.textContent.trim().startsWith('Last activity'));
    const actions = headers.find((th) => th.textContent.trim().startsWith('Actions'));
    const lastCell = table.shadowRoot.querySelector(`tbody tr td:nth-child(${index + 1})`);
    return {
      regionRight: region.getBoundingClientRect().right,
      actionsRight: actions.getBoundingClientRect().right,
      regionScrolls: region.scrollWidth > region.clientWidth,
      lastClipped: lastCell.scrollWidth > lastCell.clientWidth
    };
  });
  expect(fit.regionScrolls).toBe(false);
  expect(fit.actionsRight).toBeLessThanOrEqual(fit.regionRight);
  expect(fit.lastClipped).toBe(false);
});

test('The results order is captioned', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  await expect(page$(page).getByText('Sorted by last activity, newest first')).toBeVisible();
});

test('A results error replaces the rows and the header and filters still render', async ({page}) => {
  await openStory(page, 'components-templates-records-template--error');
  await expect(page.getByText('Could not load conversations. Try again.')).toBeVisible();
  await expect(page$(page).getByRole('heading', {name: 'Records'})).toBeVisible();
  await expect(page$(page).getByLabel('User', {exact: true}).first()).toBeVisible();
});

test('An empty result shows the empty state', async ({page}) => {
  await openStory(page, 'components-templates-records-template--empty');
  await expect(page.getByText('Conversations appear here once users start chatting.')).toBeVisible();
});

test('No matches says so and Clear filters clears every applied filter', async ({page}) => {
  await openStory(page, 'components-templates-records-template--no-results');
  await expect(page$(page).getByText('No conversations match these filters')).toBeVisible();
  const events = await captureEvents(page, 'dbp-records:apply');
  await page$(page).getByRole('button', {name: 'Clear filters'}).click();
  await expect.poll(events).toEqual([
    {values: {id: '', user: '', agent: '', state: '', timeframe: ''}, source: 'apply'}
  ]);
});

test('The mobile filter sheet opens from its story state', async ({page}) => {
  await openStory(page, 'components-templates-records-template--mobile-sheet-open', {width: 390});
  await expect(page$(page).getByRole('dialog')).toBeVisible();
});

test('Closing the mobile sheet returns focus to the Filters button', async ({page}) => {
  await openStory(page, 'components-templates-records-template--mobile-sheet-open', {width: 390});
  await page$(page).getByRole('dialog').getByRole('button', {name: /Close/}).first().click();
  await expect(page$(page).getByRole('button', {name: /Filters/})).toBeFocused();
});

test('Empty or null data renders without page errors', async ({page}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openStory(page, 'components-templates-records-template--default');
  await setProps(page, {data: null});
  await expect(page$(page).locator('.page')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Records page does not overflow horizontally at 390', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 390});
  await expectNoOverflow(page, '.page');
});

test('Long text does not overflow at 320', async ({page}) => {
  await openStory(page, 'components-templates-records-template--long-text', {width: 320});
  await expectNoOverflow(page, '.page');
});

test('A new host density replaces the local density choice, and an unrelated data update keeps it', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 1366});
  await page$(page).getByRole('button', {name: 'Cards', exact: true}).click();
  await expect(cards(page)).toBeVisible();
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, lead: 'An unrelated update'};
  });
  await expect(page$(page).getByRole('button', {name: 'Cards', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, density: 'compact'};
  });
  await expect(page$(page).getByRole('button', {name: 'Compact', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await expect(cards(page)).toBeHidden();
});

test('A new host page size replaces the local page size choice', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const size = page$(page).getByRole('combobox', {name: /rows per page/i});
  await size.selectOption('100');
  await expect(size).toHaveValue('100');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, pagination: {...el.data.pagination, pageSize: 25}};
  });
  await expect(size).toHaveValue('25');
  // A local choice survives a host update that keeps the host's page size (only the page moves).
  await size.selectOption('100');
  await expect(size).toHaveValue('100');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.data = {...el.data, pagination: {...el.data.pagination, page: 3}};
  });
  await expect(page$(page).getByText('Page 3 of', {exact: false})).toBeVisible();
  await expect(size).toHaveValue('100');
});

test('Typing in a filter re-emits the draft as dbp-records:draft-change without applying', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default');
  const drafts = await captureEvents(page, 'dbp-records:draft-change');
  const applies = await captureEvents(page, 'dbp-records:apply');
  await page$(page).getByLabel('User', {exact: true}).first().fill('lucas.s');
  await expect.poll(async () => (await drafts()).length).toBe(1);
  expect(await drafts()).toEqual([{draft: {id: '', user: 'lucas.s', agent: '', state: '', timeframe: ''}}]);
  expect(await applies()).toEqual([]);
});

test('A card with no user or no agents shows the part that exists, with no dangling separator', async ({page}) => {
  await openStory(page, 'components-templates-records-template--cards', {width: 1366});
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    const [first, second, ...rest] = el.data.results.rows;
    el.data = {...el.data, results: {...el.data.results, rows: [{...first, user: ''}, {...second, agents: ''}, ...rest]}};
  });
  const metas = page$(page).locator('ul.cards .card-meta');
  await expect(metas.nth(0)).toHaveText('Resolution Retriever');
  await expect(metas.nth(1)).toHaveText(/^onecx_user001@example\.com$/);
  await expect(metas.nth(0)).not.toContainText('·');
  await expect(metas.nth(1)).not.toContainText('·');
});

test('The size container is an inner wrapper and the host stays a plain block', async ({page}) => {
  await openStory(page, 'components-templates-records-template--default', {width: 1024});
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
