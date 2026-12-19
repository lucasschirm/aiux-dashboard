import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-entity-form';
const OVERLAY = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';
const host = (page) => page.locator(HOST);
const panel = (page) => page.locator(OVERLAY);
const saveButton = (page) => host(page).getByRole('button', {name: 'Save widget'});
const summary = (page) => host(page).getByRole('alert').filter({hasText: 'attention'});
const grid = (page) => host(page).locator('.grid');

// Narrows the form's own box while the viewport stays at its width (a desktop viewport in a narrow wrapper).
const narrow = (page, width = '240px') =>
  page.evaluate((w) => {
    document.querySelector('#storybook-root').firstElementChild.style.width = w;
  }, width);

const columnCount = (locator) =>
  locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);

test('Default shows the edit title, the required hint and every field label', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  await expect(host(page).getByRole('heading', {name: 'Edit widget', level: 2})).toBeVisible();
  await expect(host(page).getByText('Fields marked * are required. Changes apply only when you save.')).toBeVisible();
  for (const label of ['Widget key', 'Title', 'Short description', 'Type', 'Content type', 'Source system', 'Boost tier', 'Eligibility']) {
    await expect(host(page).getByLabel(label, {exact: false}).first()).toBeVisible();
  }
  await expect(host(page).getByRole('switch', {name: 'Active'})).toBeChecked();
});

test('New titles the form New and the save button names the entity', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new');
  await expect(host(page).getByRole('heading', {name: 'New widget', level: 2})).toBeVisible();
  await expect(saveButton(page)).toBeVisible();
});

test('Empty fields still show the title and the save and cancel actions', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--empty');
  await expect(host(page).getByRole('heading', {name: 'Edit widget', level: 2})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Cancel'})).toBeVisible();
  await expect(saveButton(page)).toBeVisible();
});

test('Submit with missing required fields focuses the error summary and lists each field', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await saveButton(page).click();
  await expect(summary(page)).toHaveText(/5 fields need attention before you can save\./);
  await expect(summary(page)).toBeFocused();
  for (const message of [
    'Widget key is required',
    'Title is required',
    'Short description is required',
    'Type is required',
    'Content type is required'
  ]) {
    await expect(host(page).getByRole('button', {name: message, exact: true})).toBeVisible();
  }
  expect(await saves()).toEqual([]);
});

test('A single missing field uses the singular summary and marks the field invalid', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--with-errors');
  await expect(summary(page)).toContainText('1 field needs attention before you can save.');
  await expect(host(page).getByRole('textbox', {name: 'Short description'})).toHaveAttribute('aria-invalid', 'true');
});

test('A field error is announced as an alert', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--with-errors');
  await expect(host(page).getByRole('alert').filter({hasText: 'Short description is required'})).not.toHaveCount(0);
});

test('A summary link focuses the field it names', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new');
  await saveButton(page).click();
  await host(page).getByRole('button', {name: 'Title is required'}).click();
  await expect(host(page).getByRole('textbox', {name: 'Title'})).toBeFocused();
});

test('Keyboard only: Tab reaches the first summary entry, Enter focuses its field', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new');
  await saveButton(page).click();
  await expect(summary(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(host(page).getByRole('button', {name: 'Widget key is required', exact: true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(host(page).getByRole('textbox', {name: 'Widget key'})).toBeFocused();
});

test('A field is validated after it is touched, not before', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new');
  await expect(host(page).getByText('Title is required')).toHaveCount(0);
  const title = host(page).getByRole('textbox', {name: 'Title'});
  await title.focus();
  await page.keyboard.press('Tab');
  await expect(host(page).getByText('Title is required')).toBeVisible();
  await title.focus();
  await title.fill('Renewal reminder');
  await page.keyboard.press('Tab');
  await expect(host(page).getByText('Title is required')).toHaveCount(0);
});

test('Required cascade and tags are marked invalid and listed in the summary', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.fields = el.fields.map((f) => (f.name === 'intentPath' || f.name === 'intents' ? {...f, required: true} : f));
    el.values = {...el.values, intentPath: ['', '', ''], intents: []};
  });
  await saveButton(page).click();
  await expect(host(page).getByRole('combobox', {name: 'Intents'})).toHaveAttribute('aria-invalid', 'true');
  await expect(host(page).getByRole('combobox', {name: 'JTBD'})).toHaveAttribute('aria-invalid', 'true');
  await expect(host(page).getByRole('button', {name: 'Intents is required', exact: true})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Intent is required', exact: true})).toBeVisible();
});

test('Cascade and tags values reach the save payload', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await host(page).getByRole('combobox', {name: 'JTBD'}).selectOption('support');
  await host(page).getByRole('combobox', {name: 'Intent category'}).selectOption('Cases');
  await host(page).getByRole('combobox', {name: 'Intent sub-category'}).selectOption('Case status');
  await host(page).getByRole('combobox', {name: 'Intents'}).fill('case');
  await page.keyboard.press('Enter');
  await saveButton(page).click();
  const [payload] = await saves();
  expect(payload.values.intentPath).toEqual(['support', 'Cases', 'Case status']);
  expect(payload.values.intents).toEqual(['resume_course', 'credits_expiry', 'case_update']);
});

test('The save payload carries every field as the draft holds it', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await saveButton(page).click();
  const [payload] = await saves();
  expect(payload.values).toMatchObject({
    key: 'learning_credits',
    name: 'Learning credits about to expire',
    type: 'action',
    contentType: 'learning',
    boost: 'Tier 2',
    intentPath: ['learn', 'Training', ''],
    intents: ['resume_course', 'credits_expiry'],
    eligibility: 'all',
    active: true
  });
});

test('EdgeValues renders zero, negative and very large values and saves them verbatim', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--edge-values');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await expect(host(page).getByRole('textbox', {name: 'Widget key'})).toHaveValue('0');
  await saveButton(page).click();
  const [payload] = await saves();
  expect(payload.values).toMatchObject({key: '0', name: '-5', source: '1000000'});
});

test('Dirty change emits once on the first edit and not again for later edits', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const dirty = await captureEvents(page, 'dbp-entity-form:dirty-change');
  const title = host(page).getByRole('textbox', {name: 'Title'});
  await title.fill('Learning credits 2');
  await title.fill('Learning credits 3');
  expect(await dirty()).toEqual([{dirty: true}]);
  await expect(host(page).getByRole('status').filter({hasText: 'Unsaved changes'})).toBeVisible();
});

test('Replacing values with different content clears a dirty draft and emits dirty false', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const dirty = await captureEvents(page, 'dbp-entity-form:dirty-change');
  await host(page).getByRole('textbox', {name: 'Title'}).fill('Edited title');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.values = {...el.values, name: 'Saved name'};
  });
  await expect(host(page).getByRole('textbox', {name: 'Title'})).toHaveValue('Saved name');
  expect(await dirty()).toEqual([{dirty: true}, {dirty: false}]);
});

test('Re-setting JSON-equal values keeps the draft and emits nothing', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const dirty = await captureEvents(page, 'dbp-entity-form:dirty-change');
  await host(page).getByRole('textbox', {name: 'Title'}).fill('Edited title');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.values = JSON.parse(JSON.stringify(el.values));
  });
  await expect(host(page).getByRole('textbox', {name: 'Title'})).toHaveValue('Edited title');
  expect(await dirty()).toEqual([{dirty: true}]);
});

test('Saving blocks a second submit and marks the button busy', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--saving');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  const busy = host(page).getByRole('button', {name: 'Saving…'});
  await expect(busy).toHaveAttribute('aria-disabled', 'true');
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  // aria-disabled makes Playwright wait for enabled, so both clicks are forced past the check.
  await busy.click({force: true});
  await busy.click({force: true});
  expect(await saves()).toEqual([]);
});

test('Saving announces the status text to screen readers', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--saving');
  await expect(host(page).getByRole('status').filter({hasText: 'Saving widget…'})).toHaveCount(1);
});

test('Setting saving back to false lets the save through again', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--saving');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await setProps(page, {saving: false});
  await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'false');
  await saveButton(page).click();
  expect(await saves()).toHaveLength(1);
});

test('Cancel emits cancel once', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const cancels = await captureEvents(page, 'dbp-entity-form:cancel');
  await host(page).getByRole('button', {name: 'Cancel'}).click();
  expect(await cancels()).toHaveLength(1);
});

test('Space on the Active switch toggles it, reports the change and shows its hint', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const dirty = await captureEvents(page, 'dbp-entity-form:dirty-change');
  const toggle = host(page).getByRole('switch', {name: 'Active'});
  await expect(toggle).toHaveAccessibleDescription('Inactive widgets are not shown to users.');
  await tabTo(page, toggle);
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  expect(await dirty()).toEqual([{dirty: true}]);
});

test('Keyboard reaches the save button and shows a visible focus ring', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  await tabTo(page, saveButton(page));
  expect(await saveButton(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Enter on the save button submits the valid form once', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await tabTo(page, saveButton(page));
  await page.keyboard.press('Enter');
  expect(await saves()).toHaveLength(1);
});

test('Errors show from the submitted attribute without a click', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--with-errors');
  await expect(summary(page)).toBeVisible();
});

test('InDrawer keeps one level-2 heading, the panel title, and names the form with it', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--in-drawer');
  const headings = panel(page).getByRole('heading', {level: 2});
  await expect(headings).toHaveCount(1);
  await expect(headings).toHaveText('Edit widget');
  await expect(page.getByRole('form', {name: 'Edit widget'})).toBeVisible();
  await expect(host(page).getByRole('heading')).toHaveCount(0);
});

test('InDrawer footer Save and Cancel sit in the panel footer, inside the viewport without scrolling', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--in-drawer');
  await expect(host(page).getByRole('button', {name: 'Save widget'})).toHaveCount(0);
  await expect(panel(page).getByRole('button', {name: 'Save widget'})).toBeInViewport();
  await expect(panel(page).getByRole('button', {name: 'Cancel'})).toBeInViewport();
});

test('InDrawer footer Save emits save once', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--in-drawer');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await panel(page).getByRole('button', {name: 'Save widget'}).click();
  expect(await saves()).toHaveLength(1);
});

test('InDrawer footer Save with a missing required field focuses the summary', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--in-drawer');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await page.evaluate(() => {
    const el = document.querySelector('x-2350307-dashboar-dashboard-boilerplate-overlay-panel')
      .querySelector('x-2350307-dashboar-dashboard-boilerplate-entity-form');
    el.values = {...el.values, name: ''};
  });
  await panel(page).getByRole('button', {name: 'Save widget'}).click();
  await expect(summary(page)).toBeFocused();
  expect(await saves()).toEqual([]);
});

test('InDrawer Enter in a single-line field submits through submit()', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--in-drawer');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await host(page).getByRole('textbox', {name: 'Title'}).click();
  await page.keyboard.press('Enter');
  expect(await saves()).toHaveLength(1);
});

test('InDrawer footer Cancel emits cancel once', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--in-drawer');
  const cancels = await captureEvents(page, 'dbp-entity-form:cancel');
  await panel(page).getByRole('button', {name: 'Cancel'}).click();
  expect(await cancels()).toHaveLength(1);
});

test('The form lays out two columns when it has room and one column when narrow', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  expect(await columnCount(grid(page))).toBe(2);
  await narrow(page);
  expect(await columnCount(grid(page))).toBe(1);
});

test('Intent targeting renders as one named fieldset group', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  await expect(host(page).getByRole('group', {name: 'Intent targeting'})).toHaveCount(1);
  await expect(host(page).getByRole('group', {name: 'Intent targeting'}).getByRole('combobox', {name: 'Intents'})).toBeVisible();
});

test('Touch targets are at least 44px at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new', {width: 320});
  for (const button of [host(page).getByRole('button', {name: 'Cancel'}), saveButton(page)]) {
    expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  const toggleRow = host(page).locator('.toggle-row');
  expect((await toggleRow.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('Summary link buttons are at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--new', {width: 320});
  await saveButton(page).click();
  const link = host(page).getByRole('button', {name: 'Widget key is required', exact: true});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('Desktop buttons keep their desktop height inside a narrow wrapper at 1280px', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default', {width: 1280});
  await narrow(page);
  const height = (await saveButton(page).boundingBox()).height;
  expect(height).toBeLessThan(44);
});

test('The form reflows at 320px without horizontal scrolling', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Forced colours: the dirty dot and the error summary use system colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-entity-form--with-errors');
  const border = await host(page).locator('.summary').evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']).toContain(border);
  await host(page).getByRole('textbox', {name: 'Title'}).fill('Changed');
  const dot = await host(page).locator('.dirty-dot').evaluate((el) => ({
    adjust: getComputedStyle(el).forcedColorAdjust,
    bg: getComputedStyle(el).backgroundColor
  }));
  expect(dot.adjust).toBe('none');
  expect(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']).toContain(dot.bg);
});

test('A cascade summary entry focuses the invalid level, not the first control', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  await page.evaluate(() => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.fields = el.fields.map((f) => (f.name === 'intentPath' ? {...f, required: true} : f));
    el.values = {...el.values, intentPath: ['learn', 'Training', '']};
  });
  await saveButton(page).click();
  await host(page).getByRole('button', {name: 'Intent is required', exact: true}).click();
  await expect(host(page).getByRole('combobox', {name: 'Intent sub-category'})).toBeFocused();
});

test('Enter in a single-line field submits in the standalone layout too', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default');
  const saves = await captureEvents(page, 'dbp-entity-form:save');
  await host(page).getByRole('textbox', {name: 'Title'}).click();
  await page.keyboard.press('Enter');
  expect(await saves()).toHaveLength(1);
});

test('While clean, the footer adds no gap: Save is flush right and Cancel sits 8px before it at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-entity-form--default', {width: 320});
  const cancel = await host(page).getByRole('button', {name: 'Cancel'}).boundingBox();
  const save = await host(page).getByRole('button', {name: 'Save widget'}).boundingBox();
  const field = await host(page).getByRole('textbox', {name: 'Title'}).boundingBox();
  expect(save.x - (cancel.x + cancel.width)).toBeCloseTo(8, 0);
  expect(save.x + save.width).toBeCloseTo(field.x + field.width, 0);
});
