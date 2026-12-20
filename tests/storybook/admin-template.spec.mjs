import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-admin-template';
const page_ = (page) => page.locator(HOST);
const DEFAULT = 'components-templates-admin-template--default';
const WIDGET_ROW_EDIT = /^Edit Learning credits about to expire/;
const RESUME_EDIT = /^Edit Resume learning/;
const RESUME_DELETE = /^Delete Resume learning/;

// Assigns a new data object with the page's tab changed, the way a page reload or back/forward does.
const setDefaultTab = (page, id) =>
  page.evaluate(async (value) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, defaultTab: value};
    await element.updateComplete;
  }, id);

// True while the editor panel is open. The panel element stays rendered after it closes, so its open flag is read.
const editorOpen = (page) =>
  page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector('[data-editor-panel]')?.open === true);

// The inline save-failure alert. entity-form also renders role="alert" for its own validation summary, so filter by text.
const saveAlert = (page) => page_(page).getByRole('alert').filter({hasText: 'Save failed'});

// Records every dbp-admin:save detail, so a host answer can echo the saveId of the save it answers.
test.beforeEach(async ({page}) => {
  await page.addInitScript(() => {
    window.__saves = [];
    document.addEventListener('dbp-admin:save', (event) => window.__saves.push(event.detail));
  });
});

// The saveId of the latest dbp-admin:save, or null when none was emitted.
async function latestSaveId(page) {
  return page.evaluate(() => window.__saves.at(-1)?.saveId ?? null);
}

// Host reports a save result the way a host does: a new saveStatus object in data.editor. The saveId echoes the
// latest save by default; pass another id to test a mismatch, or null to send a result with no saveId.
async function setSaveStatus(page, saveStatus, saveId = 'latest') {
  const id = saveId === 'latest' ? await latestSaveId(page) : saveId;
  const status = id === null ? saveStatus : {...saveStatus, saveId: id};
  await page.evaluate(async (value) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, editor: {saveStatus: value}};
    await element.updateComplete;
  }, status);
}

// The entity-form's saving property inside the open editor.
async function editorSaving(page) {
  return page.evaluate(() =>
    document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector('[data-editor-form]').saving
  );
}

// Sends the same window.__status object each time, with the given saveId written onto that object.
async function sendStoredStatus(page, saveId) {
  await page.evaluate(async (id) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    window.__status.saveId = id;
    element.data = {...element.data, editor: {saveStatus: window.__status}};
    await element.updateComplete;
  }, saveId);
}

// Distinct x positions of a set of rendered boxes: the number of columns in a grid row.
async function columnCount(locator) {
  const boxes = await locator.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
  return new Set(boxes.map((box) => Math.round(box.x))).size;
}

test('Tab change emits the tab id and shows that tab', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-admin:tab-change');
  await page_(page).getByRole('tab', {name: 'Taxonomy'}).click();
  expect(await events()).toEqual([{tab: 'taxonomy'}]);
  await expect(page_(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  await expect(page_(page).getByRole('button', {name: /^Edit resume_course/})).toBeVisible();
});

test('Applying the field filters emits the conditions', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-admin:filters-apply');
  await page_(page).getByRole('button', {name: 'Apply filters'}).click();
  expect(await events()).toEqual([
    {
      tab: 'widgets',
      conditions: [
        {field: 'active', operator: 'equals', value: 'true'},
        {field: 'source', operator: 'contains', value: 'Learn'}
      ]
    }
  ]);
});

test('Removing an applied filter emits the remaining conditions', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-admin:filters-apply');
  await page_(page).getByRole('button', {name: 'Remove filter Active Equals true'}).click();
  expect(await events()).toEqual([
    {tab: 'widgets', conditions: [{field: 'source', operator: 'contains', value: 'Learn'}]}
  ]);
});

test('Saving the editor emits entity, values and mode', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByLabel('Short description').fill('Shows the next lesson.');
  const events = await captureEvents(page, 'dbp-admin:save');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const [detail] = await events();
  expect(detail.entity).toBe('widgets');
  expect(detail.mode).toBe('edit');
  expect(detail.values.key).toBe('resume_learning');
  expect(detail.values.name).toBe('Resume learning');
});

test('An edit save carries the edited row\'s id', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  // The identity field changes: the page must still find the record by the row id the editor was opened for.
  await page_(page).getByLabel('Widget key').fill('resume_learning_v2');
  const events = await captureEvents(page, 'dbp-admin:save');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const [detail] = await events();
  expect(detail).toMatchObject({entity: 'widgets', mode: 'edit', id: 'resume_learning', values: {key: 'resume_learning_v2'}});
});

test('Delete emits entity and id only after confirmation', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-admin:delete');
  await page_(page).getByRole('button', {name: RESUME_DELETE}).click();
  expect(await events()).toEqual([]);
  await page_(page).getByRole('button', {name: 'Delete', exact: true}).click();
  expect(await events()).toEqual([{entity: 'widgets', id: 'resume_learning'}]);
});

test('Closing the editor returns focus to the Edit button that opened it', async ({page}) => {
  await openStory(page, DEFAULT);
  const edit = page_(page).getByRole('button', {name: WIDGET_ROW_EDIT});
  await edit.click();
  await page_(page).getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(edit).toBeFocused();
});

test('Cancelling the delete confirmation returns focus to its Delete button', async ({page}) => {
  await openStory(page, DEFAULT);
  const remove = page_(page).getByRole('button', {name: RESUME_DELETE});
  await remove.click();
  await page_(page).getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(remove).toBeFocused();
});

test('Confirming a delete returns focus to the row Delete button while the row is still listed', async ({page}) => {
  await openStory(page, DEFAULT);
  const remove = page_(page).getByRole('button', {name: RESUME_DELETE});
  await remove.click();
  await page_(page).getByRole('button', {name: 'Delete', exact: true}).click();
  await expect(remove).toBeFocused();
});

test('Escape closes the editor and focus returns to the trigger', async ({page}) => {
  await openStory(page, DEFAULT);
  const edit = page_(page).getByRole('button', {name: WIDGET_ROW_EDIT});
  await edit.click();
  await page.keyboard.press('Escape');
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toHaveCount(0);
  await expect(edit).toBeFocused();
});

test('A toast the host sets shows the result and closes when dismissed', async ({page}) => {
  await openStory(page, DEFAULT);
  await page.evaluate(async () => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data, toast: {tone: 'success', message: 'Widget saved.'}};
    await element.updateComplete;
  });
  await expect(page_(page).getByText('Widget saved.')).toBeVisible();
  await page_(page).getByRole('button', {name: 'Dismiss toast'}).click();
  await expect(page_(page).getByText('Widget saved.')).toHaveCount(0);
});

test('Deleting a row the host then removes moves focus to the next row Edit', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: /^Delete Learning credits/}).click();
  const events = await captureEvents(page, 'dbp-admin:delete');
  await page_(page).getByRole('button', {name: 'Delete', exact: true}).click();
  expect(await events()).toEqual([{entity: 'widgets', id: 'learning_credits'}]);
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    setTimeout(() => {
      const tabs = element.data.tabs.map((tab) =>
        tab.id === 'widgets' ? {...tab, rows: tab.rows.filter((row) => row.id !== 'learning_credits')} : tab
      );
      element.data = {...element.data, tabs};
    }, 300);
  });
  await expect(page_(page).getByRole('button', {name: RESUME_EDIT})).toBeFocused();
});

test('Saving a new widget emits mode new and returns focus to New', async ({page}) => {
  await openStory(page, DEFAULT);
  const create = page_(page).getByRole('button', {name: 'New widget'});
  await create.click();
  await page_(page).getByLabel('Widget key').fill('new_widget');
  await page_(page).getByLabel('Title').fill('New widget');
  await page_(page).getByLabel('Short description').fill('Shows something new.');
  await page_(page).getByLabel(/^Type/).selectOption('action');
  await page_(page).getByLabel(/^Content type/).selectOption('learning');
  const events = await captureEvents(page, 'dbp-admin:save');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const [detail] = await events();
  expect(detail).toMatchObject({entity: 'widgets', mode: 'new', id: null, values: {key: 'new_widget', name: 'New widget'}});
  await setSaveStatus(page, {state: 'saved'});
  await expect(create).toBeFocused();
});

test('Save emits the event and keeps the panel open in the saving state', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByLabel('Short description').fill('Shows the next lesson.');
  const events = await captureEvents(page, 'dbp-admin:save');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const [detail] = await events();
  expect(detail.saveId).toEqual(expect.any(String));
  expect(await editorSaving(page)).toBe(true);
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toHaveAttribute('aria-busy', 'true');
  await expect(page_(page).getByLabel('Short description')).toHaveValue('Shows the next lesson.');
});

test('While saving, Save shows a spinner and "Saving", is dimmed with a not-allowed cursor, and stays focusable', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const save = page_(page).getByRole('button', {name: /^Saving/});
  await expect(save).toHaveAttribute('aria-disabled', 'true');
  await expect(save.locator('.spin')).toHaveCount(1);
  const style = await save.evaluate((el) => {
    const s = getComputedStyle(el);
    return {cursor: s.cursor, opacity: Number(s.opacity)};
  });
  expect(style.cursor).toBe('not-allowed');
  expect(style.opacity).toBeLessThan(1);
  await save.focus();
  await expect(save).toBeFocused();
});

test('Two consecutive errors with the same message both show and clear saving (fresh objects)', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await expect(saveAlert(page)).toHaveCount(0);
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  expect(await editorSaving(page)).toBe(false);
});

test('Reusing the same object with the right saveId works', async ({page}) => {
  await openStory(page, DEFAULT);
  await page.evaluate(() => {
    window.__status = {state: 'error', message: 'Widget key already exists.'};
  });
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await sendStoredStatus(page, await latestSaveId(page));
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await expect(saveAlert(page)).toHaveCount(0);
  // The same object, now carrying the second save's saveId: it is applied.
  await sendStoredStatus(page, await latestSaveId(page));
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  expect(await editorSaving(page)).toBe(false);
});

test('A status with the wrong or missing saveId is ignored, and Save stays saving', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'}, 'not-this-save');
  await setSaveStatus(page, {state: 'saved'}, null);
  await setSaveStatus(page, {state: 'idle'}, 'not-this-save');
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toBeVisible();
  await expect(saveAlert(page)).toHaveCount(0);
  expect(await editorSaving(page)).toBe(true);
  // The right saveId still ends the save.
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  expect(await editorSaving(page)).toBe(false);
});

test('A stale saved status does not close a freshly opened editor on an unrelated refresh', async ({page}) => {
  await openStory(page, DEFAULT);
  // The host still holds a saved result from an earlier save. No save is pending, so it is ignored.
  await setSaveStatus(page, {state: 'saved'});
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page.evaluate(async () => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {...element.data};
    await element.updateComplete;
  });
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toBeVisible();
  await expect(page_(page).getByLabel('Short description')).toBeVisible();
});

test('A rebuilt equal copy of an older error does not end the second save; the saved result with its own saveId closes the editor', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const first = await latestSaveId(page);
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'}, first);
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const second = await latestSaveId(page);
  expect(second).not.toBe(first);
  // The host re-renders with an equal copy of the first error, still carrying the first saveId.
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'}, first);
  await expect(saveAlert(page)).toHaveCount(0);
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toBeVisible();
  expect(await editorSaving(page)).toBe(true);
  await setSaveStatus(page, {state: 'saved'}, second);
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toHaveCount(0);
});

test('While saving, Cancel is aria-disabled and dimmed with a not-allowed cursor', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  const cancel = page_(page).getByRole('button', {name: 'Cancel', exact: true});
  await expect(cancel).toHaveAttribute('aria-disabled', 'false');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await expect(cancel).toHaveAttribute('aria-disabled', 'true');
  const style = await cancel.evaluate((el) => {
    const s = getComputedStyle(el);
    return {cursor: s.cursor, opacity: Number(s.opacity)};
  });
  expect(style.cursor).toBe('not-allowed');
  expect(style.opacity).toBeLessThan(1);
});

test('While saving, Escape and Cancel keep the panel open; after an error, Cancel closes it', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await page.keyboard.press('Escape');
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toBeVisible();
  // Cancel is aria-disabled while saving: Playwright waits on aria-disabled, so press it with force.
  // The press still dispatches a click, which the host must ignore.
  await page_(page).getByRole('button', {name: 'Cancel', exact: true}).click({force: true});
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toBeVisible();
  expect(await editorSaving(page)).toBe(true);
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  await expect(saveAlert(page)).toContainText('Widget key already exists.');
  await page_(page).getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toHaveCount(0);
});

test('A native close during a save reopens the panel and keeps it saving', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    host.shadowRoot.querySelector('[data-editor-panel]').shadowRoot.querySelector('dialog').close();
  });
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toBeVisible();
  await expect(page_(page).getByRole('button', {name: /^Saving/})).toBeFocused();
  const reopened = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return host.shadowRoot.querySelector('[data-editor-panel]').shadowRoot.querySelector('dialog').open;
  });
  expect(reopened).toBe(true);
  expect(await editorSaving(page)).toBe(true);
});

test('At 390 with the body scrolled down, the save error alert is scrolled into view and focus stays on Save', async ({page}) => {
  await openStory(page, DEFAULT, {width: 390});
  // At 390 the row actions come from the mobile list, labelled "Edit: <name>".
  await page_(page).getByRole('button', {name: /^Edit: Resume learning/}).click();
  await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const scroller = host.shadowRoot.querySelector('[data-editor-panel]').shadowRoot.querySelector('.body');
    scroller.scrollTop = scroller.scrollHeight;
  });
  expect(await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return host.shadowRoot.querySelector('[data-editor-panel]').shadowRoot.querySelector('.body').scrollTop;
  })).toBeGreaterThan(0);
  const save = page_(page).getByRole('button', {name: 'Save widget'});
  await save.click();
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  await expect(saveAlert(page)).toBeVisible();
  const inside = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const scroller = host.shadowRoot.querySelector('[data-editor-panel]').shadowRoot.querySelector('.body');
    const alert = host.shadowRoot.querySelector('.save-error').getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    return {top: alert.top >= box.top - 1, bottom: alert.bottom <= box.bottom + 1, height: alert.height};
  });
  expect(inside.top).toBe(true);
  expect(inside.bottom).toBe(true);
  expect(inside.height).toBeGreaterThan(0);
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toBeFocused();
});

test('An error status shows the message inline and keeps the user edits', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByLabel('Short description').fill('Shows the next lesson.');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  const alert = saveAlert(page);
  await expect(alert).toContainText('Widget key already exists.');
  expect(await editorSaving(page)).toBe(false);
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toHaveAttribute('aria-busy', 'false');
  await expect(page_(page).getByLabel('Short description')).toHaveValue('Shows the next lesson.');
  await expect(page_(page).getByLabel('Widget key')).toHaveValue('resume_learning');
});

test('An error status without a message shows the generic save failure', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await setSaveStatus(page, {state: 'error'});
  await expect(saveAlert(page)).toContainText('was not saved. Try again.');
});

test('Saving again clears the inline error until the host answers', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await setSaveStatus(page, {state: 'error', message: 'Widget key already exists.'});
  await expect(saveAlert(page)).toHaveCount(1);
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await expect(saveAlert(page)).toHaveCount(0);
  expect(await editorSaving(page)).toBe(true);
});

test('A saved status closes the panel and returns focus to the Edit button', async ({page}) => {
  await openStory(page, DEFAULT);
  const edit = page_(page).getByRole('button', {name: RESUME_EDIT});
  await edit.click();
  await page_(page).getByLabel('Short description').fill('Shows the next lesson.');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  await setSaveStatus(page, {state: 'saved'});
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toHaveCount(0);
  await expect(edit).toBeFocused();
});

test('EditorSaveError shows the failed save inline with the editor open', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--editor-save-error');
  await expect(saveAlert(page)).toContainText('Widget key "learning_credits" already exists.');
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toBeVisible();
  await expect(page_(page).getByLabel('JTBD')).toHaveValue('learn');
});

test('The host is not the size container: the inner root is, so the layout still reflows', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1024});
  const styles = await page_(page).evaluate((host) => {
    const root = host.shadowRoot.querySelector('.root');
    return {
      host: getComputedStyle(host).containerType,
      root: getComputedStyle(root).containerType,
      page: getComputedStyle(root.firstElementChild).paddingLeft
    };
  });
  expect(styles.host).toBe('normal');
  expect(styles.root).toBe('inline-size');
  // At 1024 the desktop padding (p-8, 2rem) applies through the @min-[64rem] container query.
  expect(styles.page).toBe('32px');
});

test('EditorOpen shows the intent cascade at the row path', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--editor-open');
  await expect(page_(page).getByLabel('JTBD')).toHaveValue('learn');
  await expect(page_(page).getByLabel('Intent category')).toHaveValue('Training');
  await expect(page_(page).getByLabel('Intent sub-category')).toHaveValue('Course progress');
});

test('Retry in the error state emits refresh for the tab', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--error');
  const events = await captureEvents(page, 'dbp-admin:refresh');
  await page_(page).getByRole('button', {name: 'Retry'}).click();
  expect(await events()).toEqual([{tab: 'widgets'}]);
});

test('Next page with more than one page emits page-change', async ({page}) => {
  await openStory(page, DEFAULT);
  await page.evaluate(() => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.data = {
      ...element.data,
      tabs: element.data.tabs.map((tab) =>
        tab.id === 'widgets' ? {...tab, pagination: {page: 1, pageCount: 3, pageSize: 25}} : tab
      )
    };
  });
  const events = await captureEvents(page, 'dbp-admin:page-change');
  await page_(page).getByRole('button', {name: 'Next page'}).click();
  expect(await events()).toEqual([{tab: 'widgets', page: 2}]);
});

test('The field filters toggle is at least 44px tall at 390', async ({page}) => {
  await openStory(page, DEFAULT, {width: 390});
  const box = await page_(page).locator('summary').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Long text keeps the Actions column inside the table at 1366', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--long-text', {width: 1366});
  const region = await page_(page).getByRole('region', {name: 'Widget records'}).boundingBox();
  const actions = await page_(page).getByRole('columnheader', {name: 'Actions'}).boundingBox();
  expect(actions.x + actions.width).toBeLessThanOrEqual(region.x + region.width + 1);
});

test('Refresh emits the current tab', async ({page}) => {
  await openStory(page, DEFAULT);
  const events = await captureEvents(page, 'dbp-admin:refresh');
  await page_(page).getByRole('button', {name: 'Refresh'}).click();
  expect(await events()).toEqual([{tab: 'widgets'}]);
});

test('Keyboard can reach New and open the editor with Enter', async ({page}) => {
  await openStory(page, DEFAULT);
  const create = page_(page).getByRole('button', {name: 'New widget'});
  await tabTo(page, create);
  await page.keyboard.press('Enter');
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toBeVisible();
});

test('Desktop at 1366 shows the widget table with seven data columns and Actions', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1366});
  await expect(page_(page).getByRole('columnheader')).toHaveCount(8);
  await expect(page_(page).getByRole('button', {name: WIDGET_ROW_EDIT})).toBeVisible();
});

test('Tablet at 696 keeps the table in its scroll region', async ({page}) => {
  await openStory(page, DEFAULT, {width: 696});
  await expect(page_(page).getByRole('region', {name: 'Widget records'})).toBeVisible();
  await expect(page_(page).getByRole('columnheader')).toHaveCount(8);
});

test('Mobile at 390 shows one list row per widget with an Edit action', async ({page}) => {
  await openStory(page, DEFAULT, {width: 390});
  await expect(page_(page).getByRole('button', {name: /^Edit: /})).toHaveCount(2);
  await expect(page_(page).getByRole('columnheader')).toHaveCount(0);
  expect(await columnCount(page_(page).getByRole('button', {name: /^Edit: /}))).toBe(1);
});

test('No horizontal overflow at 390', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--long-text', {width: 390});
  await expectNoOverflow(page);
});

test('A new tab from the page replaces the user\'s choice', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('tab', {name: 'Taxonomy'}).click();
  await expect(page_(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  // The page moves to Exposures (defaultTab was widgets): the page's tab replaces the user's Taxonomy choice.
  await setDefaultTab(page, 'exposures');
  await expect(page_(page).getByRole('tab', {name: /^Exposures/})).toHaveAttribute('aria-selected', 'true');
  await expect(page_(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'false');
});

test('Re-sending the same tab from the page keeps the user\'s choice', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('tab', {name: 'Taxonomy'}).click();
  await expect(page_(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  // A reload re-sends the page's value (widgets, unchanged): the user's Taxonomy choice stays.
  await setDefaultTab(page, 'widgets');
  await expect(page_(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  await expect(page_(page).getByRole('tab', {name: 'Widgets'})).toHaveAttribute('aria-selected', 'false');
});

test('A page tab change closes an open editor without emitting tab-change', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--editor-open');
  const events = await captureEvents(page, 'dbp-admin:tab-change');
  expect(await editorOpen(page)).toBe(true);
  await setDefaultTab(page, 'taxonomy');
  await expect(page_(page).getByRole('tab', {name: 'Taxonomy'})).toHaveAttribute('aria-selected', 'true');
  expect(await editorOpen(page)).toBe(false);
  expect(await events()).toEqual([]);
});

test('An editor opened from the page (initialEditor) saves with that row id', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--editor-open');
  await page_(page).getByLabel('Short description').fill('Shows the next lesson.');
  const events = await captureEvents(page, 'dbp-admin:save');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const [detail] = await events();
  expect(detail).toMatchObject({entity: 'widgets', mode: 'edit', id: 'learning_credits'});
});

test('Edit row A, cancel, then edit row B and save emits row B\'s id', async ({page}) => {
  await openStory(page, DEFAULT);
  await page_(page).getByRole('button', {name: WIDGET_ROW_EDIT}).click();
  await page_(page).getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(page_(page).getByRole('button', {name: 'Save widget'})).toHaveCount(0);
  await page_(page).getByRole('button', {name: RESUME_EDIT}).click();
  await page_(page).getByLabel('Short description').fill('Shows the next lesson.');
  const events = await captureEvents(page, 'dbp-admin:save');
  await page_(page).getByRole('button', {name: 'Save widget'}).click();
  const [detail] = await events();
  expect(detail).toMatchObject({mode: 'edit', id: 'resume_learning'});
});

test('A page tab change closes an open delete confirmation without emitting delete', async ({page}) => {
  await openStory(page, 'components-templates-admin-template--delete-confirm');
  const events = await captureEvents(page, 'dbp-admin:delete');
  await expect(page_(page).getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
  await setDefaultTab(page, 'taxonomy');
  await expect(page_(page).getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
  expect(await events()).toEqual([]);
});

test('A tab with one record reads its count in the singular', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1366});
  await page_(page).evaluate((el) => {
    const tabs = el.data.tabs.map((tab) => (tab.id === 'widgets' ? {...tab, rows: tab.rows.slice(0, 1)} : tab));
    el.data = {...el.data, tabs};
  });
  await expect(page_(page).getByText('1 record found', {exact: true})).toBeVisible();
  await expect(page_(page).getByText('records found', {exact: false})).toHaveCount(0);
  await expect(page_(page).getByRole('status').filter({hasText: 'record found'})).toHaveCount(1);
});

test('A tab without labels uses the generic complete labels, never an entity noun', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1366});
  await page_(page).evaluate((el) => {
    const tabs = el.data.tabs.map((tab) => {
      const copy = {...tab};
      delete copy.labels;
      return copy;
    });
    el.data = {...el.data, tabs};
  });
  await expect(page_(page).getByRole('button', {name: 'New record', exact: true})).toBeVisible();
  await expect(page_(page).getByRole('button', {name: 'New widget', exact: true})).toHaveCount(0);
  await page_(page).getByRole('button', {name: 'New record', exact: true}).click();
  await expect(page_(page).getByRole('button', {name: 'Save record', exact: true})).toBeVisible();
  await expect(page_(page).getByRole('button', {name: 'Save widget', exact: true})).toHaveCount(0);
  await page_(page).getByRole('button', {name: 'Cancel', exact: true}).click();
  await page_(page).getByRole('button', {name: RESUME_DELETE}).click();
  await expect(page_(page).getByText('Delete this record?', {exact: true})).toBeVisible();
});

test('The page labels of a tab replace the generic ones', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1366});
  await expect(page_(page).getByRole('button', {name: 'New widget', exact: true})).toBeVisible();
  await expect(page_(page).getByRole('button', {name: 'New record', exact: true})).toHaveCount(0);
});
