import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow} from './support/components.mjs';
import {navigations, templateData} from './support/pages.mjs';

const TEMPLATE = 'x-2350307-dashboar-dashboard-boilerplate-admin-template';
const story = (name) => `pages-admin--${name}`;
const root = (page) => page.locator(TEMPLATE);
const data = (page) => templateData(page, TEMPLATE);
// The editor panel is in the template's shadow root, one level below the page element.
const editorOpen = (page) =>
  page.evaluate(
    (tag) =>
      document.querySelector('#storybook-root').firstElementChild.shadowRoot
        .querySelector(tag).shadowRoot.querySelector('[data-editor-panel]')?.open === true,
    TEMPLATE
  );
const toast = (page, text) => page.getByText(text, {exact: true});

// Waits until the template's own animations (the editor's slide-in) have finished, so clicks land on a settled control.
async function settleTemplate(page) {
  await expect
    .poll(() =>
      page.evaluate(
        (tag) =>
          document.querySelector('#storybook-root').firstElementChild.shadowRoot
            .querySelector(tag).shadowRoot.getAnimations({subtree: true}).length,
        TEMPLATE
      )
    )
    .toBe(0);
}

// Opens the field filters, adds one condition and applies it through the real controls.
async function applyFilter(page, {field, operator, value}) {
  await root(page).getByRole('button', {name: 'Add filter'}).click();
  await root(page).getByRole('combobox', {name: 'Filter 1 field'}).selectOption(field);
  await root(page).getByRole('combobox', {name: 'Filter 1 operator'}).selectOption(operator);
  await root(page).getByRole('textbox', {name: 'Filter 1 value'}).fill(value);
  await root(page).getByRole('button', {name: 'Apply filters'}).click();
}

test('Default sets the document title and renders the widgets tab on page 1', async ({page}) => {
  await openStory(page, story('default'));
  await expect(page).toHaveTitle('Manage');
  await expect(root(page)).toBeVisible();
  await expect(root(page).getByRole('heading', {name: 'Administration'})).toBeVisible();
  await expect(root(page).getByRole('tab', {name: 'Widgets'})).toHaveAttribute('aria-selected', 'true');
  await expect(root(page).getByText('Page 1 of 3 · 25 per page', {exact: true})).toBeVisible();
  const current = await data(page);
  expect(current.defaultTab).toBe('widgets');
  expect(current.tabs[0].rows).toHaveLength(25);
  expect(current.tabs[0].applied).toEqual([]);
});

test('DeepLinked restores the second tab and its condition on first paint', async ({page}) => {
  await openStory(page, story('deep-linked'));
  await expect(root(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  await expect(root(page).getByRole('button', {name: 'Remove filter JTBD tag Equals Get support'})).toBeVisible();
  const current = await data(page);
  expect(current.defaultTab).toBe('taxonomy');
  expect(current.tabs[1].applied).toEqual([{field: 'jtbd', operator: 'equals', value: 'Get support'}]);
  expect(current.tabs[1].rows.every((row) => row.jtbd === 'Get support')).toBe(true);
});

test('InvalidUrl falls back to the defaults without errors or navigation', async ({page}) => {
  const {errors} = await openStory(page, story('invalid-url'));
  expect(errors).toEqual([]);
  const invalid = await data(page);
  expect(invalid.defaultTab).toBe('widgets');
  expect(await navigations(page)).toEqual([]);
  await expect(root(page).getByText('Page 1 of 3 · 25 per page', {exact: true})).toBeVisible();

  await openStory(page, story('default'));
  expect(await data(page)).toEqual(invalid);
});

test('a non-allowlisted condition in the URL is dropped and is not written back', async ({page}) => {
  await openStory(page, story('invalid-url'));
  expect((await data(page)).tabs[0].applied).toEqual([]);
  await root(page).getByRole('button', {name: 'Next page'}).click();
  expect(await navigations(page)).toEqual([{path: '/admin', query: {page: '2'}, shallow: true, replace: false}]);
});

test('Empty shows the no-match state, and clearing the filters restores the rows on page 1', async ({page}) => {
  await openStory(page, story('empty'));
  await expect(root(page).getByText('No widget matches the filters.', {exact: true})).toBeVisible();
  expect((await data(page)).tabs[0].rows).toEqual([]);
  await root(page).getByRole('button', {name: 'Clear all'}).click();
  expect((await navigations(page)).at(-1)).toEqual({path: '/admin', query: {}, shallow: true, replace: false});
  await expect(root(page).getByText('Page 1 of 3 · 25 per page', {exact: true})).toBeVisible();
  expect((await data(page)).tabs[0].rows).toHaveLength(25);
});

test('a tab change records a push with the tab and resets the query and page', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('tab', {name: 'Config'}).click();
  expect((await navigations(page)).at(-1)).toEqual({path: '/admin', query: {tab: 'config'}, shallow: true, replace: false});
  await expect(root(page).getByRole('tab', {name: 'Config'})).toHaveAttribute('aria-selected', 'true');
  expect((await data(page)).defaultTab).toBe('config');
});

test('a filter applied in the UI records the encoded query and resets the page', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Next page'}).click();
  await applyFilter(page, {field: 'source', operator: 'contains', value: 'Learn'});
  expect((await navigations(page)).at(-1)).toEqual({
    path: '/admin',
    query: {query: 'source:contains:Learn'},
    shallow: true,
    replace: false
  });
  await expect(root(page).getByText('Page 1 of 1 · 25 per page', {exact: true})).toBeVisible();
  expect((await data(page)).tabs[0].applied).toEqual([{field: 'source', operator: 'contains', value: 'Learn'}]);
});

test('Next page records only the page key and shows page 2', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'Next page'}).click();
  expect(await navigations(page)).toEqual([{path: '/admin', query: {page: '2'}, shallow: true, replace: false}]);
  await expect(root(page).getByText('Page 2 of 3 · 25 per page', {exact: true})).toBeVisible();
});

test('Refresh reloads the same state without writing the URL', async ({page}) => {
  await openStory(page, story('deep-linked'));
  const before = await data(page);
  await root(page).getByRole('button', {name: 'Refresh'}).click();
  expect(await navigations(page)).toEqual([]);
  expect(await data(page)).toEqual(before);
});

// Back and forward re-run the loader: the router delivers the earlier loader data to the page.
async function deliverLoaderData(page, loaderData) {
  await page.evaluate((payload) => {
    document.querySelector('#storybook-root').firstElementChild.setLoaderData({
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/admin',
      ...payload
    });
  }, loaderData);
}

test('Back restores the earlier tab; a refresh keeps the tab the user chose', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('tab', {name: 'Config'}).click();
  await expect(root(page).getByRole('tab', {name: 'Config'})).toHaveAttribute('aria-selected', 'true');
  await root(page).getByRole('button', {name: 'Refresh'}).click();
  await expect(root(page).getByRole('tab', {name: 'Config'})).toHaveAttribute('aria-selected', 'true');
  await deliverLoaderData(page, {
    state: {tab: 'exposures', query: '', page: 1},
    result: await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.result)
  });
  await expect(root(page).getByRole('tab', {name: 'Exposures'})).toHaveAttribute('aria-selected', 'true');
  expect((await data(page)).defaultTab).toBe('exposures');
});

test('a failed save shows the error inline and keeps the editor open with the edits', async ({page}) => {
  await openStory(page, story('save-error'));
  await root(page).getByRole('button', {name: 'New taxonomy entry'}).click();
  await root(page).getByLabel(/^Intent\s*\*?$/).fill('resume_course');
  await root(page).getByLabel(/^Taxonomy ID\s*\*?$/).fill('TX-9999');
  await root(page).getByLabel(/^JTBD tag\s*\*?$/).selectOption('Get support');
  await settleTemplate(page);
  await root(page).getByRole('button', {name: 'Save taxonomy entry'}).click();
  await expect(root(page).getByText('A taxonomy entry with this Intent already exists.', {exact: true})).toBeVisible();
  expect(await editorOpen(page)).toBe(true);
  await expect(root(page).getByLabel(/^Intent\s*\*?$/)).toHaveValue('resume_course');
});

test('a successful save closes the editor, shows the toast and lists the new row', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: 'New widget'}).click();
  await root(page).getByLabel('Widget key').fill('quiz_nudge');
  await root(page).getByLabel('Title').fill('Quiz nudge');
  await root(page).getByLabel('Short description').fill('Reminds learners to take the quiz.');
  await root(page).getByLabel(/^Type/).selectOption('action');
  await root(page).getByLabel(/^Content type/).selectOption('learning');
  await settleTemplate(page);
  await root(page).getByRole('button', {name: 'Save widget'}).click();
  await expect.poll(() => editorOpen(page)).toBe(false);
  await expect(toast(page, 'Saved widget.')).toBeVisible();
  await expect(root(page).getByRole('button', {name: 'Edit Quiz nudge'})).toBeVisible();
  expect((await data(page)).tabs[0].rows[0].id).toBe('quiz_nudge');
});

// The template sends the opened record's id with dbp-admin:save in edit mode, so a renamed key still finds the record.
test('renaming the identity field on edit saves and shows the renamed row', async ({page}) => {
  await openStory(page, story('default'));
  await root(page).getByRole('button', {name: /^Edit Resume learning$/}).click();
  await root(page).getByLabel('Widget key').fill('resume_learning_renamed');
  await settleTemplate(page);
  await root(page).getByRole('button', {name: 'Save widget'}).click();
  await expect.poll(() => editorOpen(page)).toBe(false);
  await expect(toast(page, 'Saved widget.')).toBeVisible();
  expect((await data(page)).tabs[0].rows.some((row) => row.id === 'resume_learning_renamed')).toBe(true);
});

test('deleting the only row of the last page lands on the previous page', async ({page}) => {
  await openStory(page, story('default'));
  // Set up the edge directly: taxonomy filtered to 26 rows (a page and one), page 2 delivered as the router does on
  // a deep link. The only row on page 2 is deleted through the UI.
  const query = 'jtbd:contains:r';
  const total = await page.evaluate(async (value) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const found = await element.constructor.loadResult({tab: 'taxonomy', query: value, page: 1}, {params: {}, basePath: ''});
    return found.pagination.total;
  }, query);
  expect(total).toBe(26);
  await page.evaluate(async (value) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    const state = {tab: 'taxonomy', query: value, page: 2};
    const result = await element.constructor.loadResult(state, {params: {}, basePath: ''});
    element.setLoaderData({
      state,
      result,
      error: false,
      params: {},
      basePath: '/aiux/dashboard-boilerplate',
      pagePath: '/admin'
    });
  }, query);
  await expect(root(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  await expect(root(page).getByText('Page 2 of 2 · 25 per page', {exact: true})).toBeVisible();
  await expect(root(page).getByRole('button', {name: /^Delete /})).toHaveCount(1);

  await root(page).getByRole('button', {name: /^Delete /}).click();
  await root(page).getByRole('button', {name: 'Delete', exact: true}).click();
  await expect(toast(page, 'Deleted the taxonomy entry.')).toBeVisible();
  await expect(root(page).getByText('Page 1 of 1 · 25 per page', {exact: true})).toBeVisible();
  expect((await data(page)).tabs[1].pagination.page).toBe(1);
  // Exactly one navigation: the clamp to page 1, which replaces the page-2 entry and keeps the tab and condition.
  expect(await navigations(page)).toEqual([
    {path: '/admin', query: {tab: 'taxonomy', query}, shallow: true, replace: true}
  ]);
});

test('Default at 390 has no horizontal overflow', async ({page}) => {
  await openStory(page, story('default'), {width: 390});
  await expectNoOverflow(page, TEMPLATE);
  await expect(root(page).getByRole('heading', {name: 'Administration'})).toBeVisible();
});

// The page's latest saveStatus and toast, as the template receives them.
const pageStatus = async (page) => {
  const current = await data(page);
  return {saveStatus: current.editor?.saveStatus ?? null, toast: current.toast};
};

// Sends a dbp-admin:save or dbp-admin:delete the way the template does, straight to the template element.
const emitAdmin = (page, type, detail) =>
  page.evaluate(
    ({tag, name, payload}) => {
      const element = document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(tag);
      element.dispatchEvent(new CustomEvent(name, {detail: payload, bubbles: true, composed: true}));
    },
    {tag: TEMPLATE, name: type, payload: detail}
  );

test('a save for an unknown entity is answered with an error carrying its saveId', async ({page}) => {
  await openStory(page, story('default'));
  await emitAdmin(page, 'dbp-admin:save', {entity: 'nope', values: {}, mode: 'new', saveId: 'unknown-1'});
  await expect.poll(async () => (await pageStatus(page)).saveStatus?.saveId).toBe('unknown-1');
  const {saveStatus} = await pageStatus(page);
  expect(saveStatus.state).toBe('error');
  expect(saveStatus.message).toBe('The nope was not saved. Try again.');
});

test('a save in edit mode for a record that no longer exists is answered with an error and its saveId', async ({page}) => {
  await openStory(page, story('default'));
  await emitAdmin(page, 'dbp-admin:save', {
    entity: 'widgets',
    values: {key: 'ghost', name: 'Ghost', description: 'x', type: 'action', contentType: 'learning', source: '', boost: '', active: true},
    mode: 'edit',
    id: null,
    saveId: 'missing-1'
  });
  await expect.poll(async () => (await pageStatus(page)).saveStatus?.saveId).toBe('missing-1');
  expect((await pageStatus(page)).saveStatus).toEqual({
    state: 'error',
    saveId: 'missing-1',
    message: 'This widget no longer exists. Refresh and try again.'
  });
});

test('each save result carries the saveId of the event it answers', async ({page}) => {
  await openStory(page, story('default'));
  await emitAdmin(page, 'dbp-admin:save', {entity: 'nope', values: {}, mode: 'new', saveId: 'first'});
  await expect.poll(async () => (await pageStatus(page)).saveStatus?.saveId).toBe('first');
  await emitAdmin(page, 'dbp-admin:save', {entity: 'widgets', values: {}, mode: 'new', saveId: 'second'});
  await expect.poll(async () => (await pageStatus(page)).saveStatus?.saveId).toBe('second');
  expect((await pageStatus(page)).saveStatus.state).toBe('error');
});

test('a delete that the service refuses shows the error toast and keeps the page', async ({page}) => {
  await openStory(page, story('default'));
  await emitAdmin(page, 'dbp-admin:delete', {entity: 'widgets', id: 'ghost'});
  await expect(toast(page, 'The widget could not be deleted. Try again.')).toBeVisible();
  expect((await pageStatus(page)).toast.tone).toBe('error');
  await expect(root(page).getByText('Page 1 of 3 · 25 per page', {exact: true})).toBeVisible();
});

test('a tab change shows the new tab as loading until its own answer arrives', async ({page}) => {
  await openStory(page, story('slow-tab'));
  await root(page).getByRole('tab', {name: 'Config'}).click();
  // The Config answer takes 400 ms: until then the Config tab is loading and no widget row is shown.
  await expect.poll(async () => (await data(page)).tabs[2].state).toBe('loading');
  expect((await data(page)).tabs[2].rows).toEqual([]);
  await expect(root(page).getByRole('tab', {name: 'Config'})).toHaveAttribute('aria-selected', 'true');
  await expect.poll(async () => (await data(page)).tabs[2].state, {timeout: 5000}).toBe('ready');
  const config = await data(page);
  expect(config.tabs[2].rows.map((row) => row.id)).toContain('weight.importance');
  expect(config.tabs[2].columns.map((column) => column.key)).toContain('value');
});
