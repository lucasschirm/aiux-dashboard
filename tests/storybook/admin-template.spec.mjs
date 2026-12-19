import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-admin-template';
const page_ = (page) => page.locator(HOST);
const DEFAULT = 'components-templates-admin-template--default';
const WIDGET_ROW_EDIT = /^Edit Learning credits about to expire/;
const RESUME_EDIT = /^Edit Resume learning/;
const RESUME_DELETE = /^Delete Resume learning/;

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
  expect(detail).toMatchObject({entity: 'widgets', mode: 'new', values: {key: 'new_widget', name: 'New widget'}});
  await expect(create).toBeFocused();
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
