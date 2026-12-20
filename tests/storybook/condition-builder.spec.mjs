import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

// Wraps the component in a narrow box, as a page column would.
const narrowWrapper = (page, px) =>
  page.evaluate((width) => {
    document.querySelector('#storybook-root').firstElementChild.style.width = `${width}px`;
  }, px);

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-condition-builder';
const host = (page) => page.locator(HOST);
const DEFAULT = 'components-organisms-condition-builder--default';
const APPLY = 'dbp-condition-builder:apply';
const CLEAR = 'dbp-condition-builder:clear';

test('Each operator list follows its field type, and booleans offer Yes and No', async ({page}) => {
  await openStory(page, DEFAULT);
  const operator = host(page).getByRole('combobox', {name: 'Filter 1 operator'});
  await expect(operator.locator('option')).toHaveText(['Equals', 'Greater than', 'Less than', 'Is empty']);
  await host(page).getByRole('combobox', {name: 'Filter 1 field'}).selectOption('title');
  await expect(operator.locator('option')).toHaveText(['Contains', 'Equals', 'Starts with', 'Is empty', 'Is not empty']);
  await host(page).getByRole('combobox', {name: 'Filter 1 field'}).selectOption('active');
  await expect(operator.locator('option')).toHaveText(['Equals']);
  await expect(host(page).getByRole('combobox', {name: 'Filter 1 value'}).locator('option')).toHaveText(['Yes', 'No']);
});

test('An empty value shows its error only after the value field is left', async ({page}) => {
  await openStory(page, DEFAULT);
  await host(page).getByRole('button', {name: 'Add filter'}).click();
  await expect(host(page).getByRole('combobox', {name: 'Filter 3 field'})).toBeFocused();
  // The alert container is always rendered (it is the live region); it stays empty until an error shows.
  await expect(host(page).getByRole('alert')).toBeEmpty();
  await host(page).getByRole('textbox', {name: 'Filter 3 value'}).click();
  await page.keyboard.press('Tab');
  await expect(host(page).getByRole('alert')).toContainText('Enter a value for filter 3, or choose');
  await expect(host(page).getByRole('textbox', {name: 'Filter 3 value'})).toHaveAttribute('aria-invalid', 'true');
});

test('Apply with an empty value focuses the first invalid value and emits nothing', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Add filter'}).click();
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  await expect(host(page).getByRole('textbox', {name: 'Filter 3 value'})).toBeFocused();
  expect(await applied()).toEqual([]);
});

test('A story that starts with an invalid condition shows its error and Apply focuses it', async ({page}) => {
  await openStory(page, 'components-organisms-condition-builder--with-errors');
  await expect(host(page).getByRole('alert')).toContainText('Enter a value for filter 1, or choose');
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  await expect(host(page).getByRole('textbox', {name: 'Filter 1 value'})).toBeFocused();
  expect(await applied()).toEqual([]);
});

test('Apply emits the structured conditions with allowlisted field keys', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  expect(await applied()).toEqual([
    {
      conditions: [
        {field: 'boost', operator: 'greater_than', value: '1'},
        {field: 'active', operator: 'equals', value: 'true'}
      ]
    }
  ]);
});

test('An edited value is not applied until Apply is pressed', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('spinbutton', {name: 'Filter 1 value'}).fill('5');
  await expect(host(page).getByRole('status')).toHaveText('Not applied yet');
  expect(await applied()).toEqual([]);
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  expect((await applied())[0].conditions[0]).toEqual({field: 'boost', operator: 'greater_than', value: '5'});
  // The component waits for the host: the line clears only once the host passes the applied values back.
  await expect(host(page).getByRole('status')).toHaveText('Not applied yet');
  await setProps(page, {
    applied: [
      {field: 'boost', operator: 'greater_than', value: '5'},
      {field: 'active', operator: 'equals', value: 'true'}
    ]
  });
  await expect(host(page).getByRole('status')).toHaveText('');
});

test('Edge numbers pass through to the applied conditions unchanged', async ({page}) => {
  await openStory(page, 'components-organisms-condition-builder--edge-values');
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  const [{conditions}] = await applied();
  expect(conditions.map((c) => c.value)).toEqual(['0', '-1', '1000000', '0.5']);
  expect(conditions.map((c) => c.operator)).toEqual(['equals', 'less_than', 'equals', 'greater_than']);
});

test('Remove moves focus to the next row', async ({page}) => {
  await openStory(page, DEFAULT);
  await host(page).getByRole('button', {name: 'Remove filter 1'}).click();
  await expect(host(page).getByRole('combobox', {name: 'Filter 1 field'})).toBeFocused();
  await expect(host(page).getByRole('combobox', {name: 'Filter 1 field'})).toHaveValue('active');
  await expect(host(page).getByRole('combobox', {name: 'Filter 2 field'})).toHaveCount(0);
});

test('Add filter is disabled at the maximum', async ({page}) => {
  await openStory(page, 'components-organisms-condition-builder--at-max');
  await expect(host(page).getByRole('button', {name: 'Add filter'})).toBeDisabled();
  await expect(host(page).getByText('12 of 12 conditions')).toBeVisible();
});

test('Keyboard: Enter on Add filter adds a row and focuses its field', async ({page}) => {
  await openStory(page, DEFAULT);
  const add = host(page).getByRole('button', {name: 'Add filter'});
  await tabTo(page, add);
  await page.keyboard.press('Enter');
  await expect(host(page).getByRole('combobox', {name: 'Filter 3 field'})).toBeFocused();
});

test('Clear filters emits clear and empties the rows', async ({page}) => {
  await openStory(page, DEFAULT);
  const cleared = await captureEvents(page, CLEAR);
  await host(page).getByRole('button', {name: 'Clear filters'}).click();
  expect(await cleared()).toEqual([{}]);
  await expect(host(page).getByRole('combobox', {name: 'Filter 1 field'})).toHaveCount(0);
  await expect(host(page).getByText('0 of 12 conditions')).toBeVisible();
});

test('Focus shows a ring on a keyboard-focused control', async ({page}) => {
  await openStory(page, DEFAULT);
  const field = host(page).getByRole('combobox', {name: 'Filter 1 field'});
  await tabTo(page, field);
  expect(await field.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Add filter and remove buttons are at least 44px tall at 320px', async ({page}) => {
  await openStory(page, DEFAULT, {width: 320});
  const add = await host(page).getByRole('button', {name: 'Add filter'}).boundingBox();
  const remove = await host(page).getByRole('button', {name: 'Remove filter 1'}).boundingBox();
  expect(add.height).toBeGreaterThanOrEqual(44);
  expect(remove.height).toBeGreaterThanOrEqual(44);
});

test('Long field labels and values do not overflow at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-condition-builder--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('A text value switched to a number field is invalid: Apply focuses it and emits nothing', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Add filter'}).click();
  await host(page).getByRole('textbox', {name: 'Filter 3 value'}).fill('abc');
  await host(page).getByRole('combobox', {name: 'Filter 3 field'}).selectOption('boost');
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  await expect(host(page).getByRole('spinbutton', {name: 'Filter 3 value'})).toBeFocused();
  await expect(host(page).getByRole('spinbutton', {name: 'Filter 3 value'})).toHaveAttribute('aria-invalid', 'true');
  expect(await applied()).toEqual([]);
});

test('A loaded number value that is not a number is invalid and Apply focuses it', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await setProps(page, {applied: [{field: 'boost', operator: 'equals', value: 'abc'}]});
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  await expect(host(page).getByRole('spinbutton', {name: 'Filter 1 value'})).toBeFocused();
  expect(await applied()).toEqual([]);
});

test('Two invalid rows are named in one message, and each shows an error icon', async ({page}) => {
  await openStory(page, DEFAULT);
  await host(page).getByRole('button', {name: 'Add filter'}).click();
  await host(page).getByRole('button', {name: 'Add filter'}).click();
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  await expect(host(page).getByRole('alert')).toContainText('Enter a value for filters 3 and 4');
  await expect(host(page).locator('.val-icon')).toHaveCount(2);
});

test('is_empty disables the value, shows no error, and emits an empty value', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('combobox', {name: 'Filter 1 operator'}).selectOption('is_empty');
  await expect(host(page).getByRole('spinbutton', {name: 'Filter 1 value'})).toBeDisabled();
  await expect(host(page).getByRole('alert')).toBeEmpty();
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  expect((await applied())[0].conditions[0]).toEqual({field: 'boost', operator: 'is_empty', value: ''});
});

test('An applied condition on a field outside the allowlist is dropped', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await setProps(page, {
    applied: [
      {field: 'secret_column', operator: 'equals', value: 'x'},
      {field: 'active', operator: 'equals', value: 'true'}
    ]
  });
  await expect(host(page).getByRole('combobox', {name: 'Filter 2 field'})).toHaveCount(0);
  await host(page).getByRole('button', {name: 'Apply filters'}).click();
  expect((await applied())[0].conditions).toEqual([{field: 'active', operator: 'equals', value: 'true'}]);
});

test('max smaller than the applied count truncates the rows; a missing max falls back to 12', async ({page}) => {
  await openStory(page, DEFAULT);
  await setProps(page, {max: 1});
  await expect(host(page).getByRole('combobox', {name: 'Filter 2 field'})).toHaveCount(0);
  await expect(host(page).getByText('1 of 1 condition', {exact: true})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Add filter'})).toBeDisabled();
  await setProps(page, {max: undefined});
  await expect(host(page).getByText('1 of 12 conditions')).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Add filter'})).toBeEnabled();
});

test('An applied list of null renders without errors', async ({page}) => {
  await openStory(page, DEFAULT);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await setProps(page, {applied: null});
  await expect(host(page).getByText('0 of 12 conditions')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Keyboard: Enter and Space on Remove remove rows, and focus moves to Add filter when none are left', async ({page}) => {
  await openStory(page, DEFAULT);
  await tabTo(page, host(page).getByRole('button', {name: 'Remove filter 1'}));
  await page.keyboard.press('Enter');
  await expect(host(page).getByRole('combobox', {name: 'Filter 1 field'})).toHaveValue('active');
  await tabTo(page, host(page).getByRole('button', {name: 'Remove filter 1'}));
  await page.keyboard.press('Space');
  await expect(host(page).getByRole('combobox', {name: 'Filter 1 field'})).toHaveCount(0);
  await expect(host(page).getByRole('button', {name: 'Add filter'})).toBeFocused();
});

test('Keyboard: Enter on Apply filters applies the draft', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await tabTo(page, host(page).getByRole('button', {name: 'Apply filters'}));
  await page.keyboard.press('Enter');
  expect(await applied()).toHaveLength(1);
});

test('Touch targets are 44px only on a phone viewport, whatever the wrapper width', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1280});
  await narrowWrapper(page, 300);
  const desktop = await host(page).getByRole('combobox', {name: 'Filter 1 field'}).boundingBox();
  expect(desktop.height).toBeLessThan(44);
  await openStory(page, DEFAULT, {width: 390});
  await narrowWrapper(page, 300);
  const phone = await host(page).getByRole('combobox', {name: 'Filter 1 field'}).boundingBox();
  const apply = await host(page).getByRole('button', {name: 'Apply filters'}).boundingBox();
  expect(phone.height).toBeGreaterThanOrEqual(44);
  expect(apply.height).toBeGreaterThanOrEqual(44);
});

test('From a 580px container the field, operator and value share a row with an 8px gap', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '580px';
  });
  const field = await host(page).getByRole('combobox', {name: 'Filter 1 field'}).boundingBox();
  const operator = await host(page).getByRole('combobox', {name: 'Filter 1 operator'}).boundingBox();
  const value = await host(page).getByRole('spinbutton', {name: 'Filter 1 value'}).boundingBox();
  expect(Math.abs(operator.y - field.y)).toBeLessThan(1);
  expect(Math.abs(value.y - field.y)).toBeLessThan(1);
  expect(Math.abs(operator.x - (field.x + field.width) - 8)).toBeLessThan(1);
});

test('Below 34rem the field, operator and value stack', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '480px';
  });
  const field = await host(page).getByRole('combobox', {name: 'Filter 1 field'}).boundingBox();
  const operator = await host(page).getByRole('combobox', {name: 'Filter 1 operator'}).boundingBox();
  const value = await host(page).getByRole('spinbutton', {name: 'Filter 1 value'}).boundingBox();
  expect(operator.y).toBeGreaterThanOrEqual(field.y + field.height - 1);
  expect(value.y).toBeGreaterThanOrEqual(operator.y + operator.height - 1);
});

test('At 390px the remove button is top-aligned with the field on its row', async ({page}) => {
  await openStory(page, DEFAULT, {width: 390});
  const row = await host(page).locator('.row').first().boundingBox();
  const field = await host(page).getByRole('combobox', {name: 'Filter 1 field'}).boundingBox();
  const remove = await host(page).getByRole('button', {name: 'Remove filter 1'}).boundingBox();
  expect(remove.y).toBeGreaterThanOrEqual(row.y);
  expect(Math.abs(remove.y - field.y)).toBeLessThan(1);
});

test('An equal fresh applied array keeps the user edit', async ({page}) => {
  await openStory(page, DEFAULT);
  await host(page).getByRole('spinbutton', {name: 'Filter 1 value'}).fill('7');
  const fresh = await host(page).evaluate((el) => JSON.parse(JSON.stringify(el.applied)));
  await setProps(page, {applied: fresh});
  await expect(host(page).getByRole('spinbutton', {name: 'Filter 1 value'})).toHaveValue('7');
});

test('Each control fills its grid cell without overlapping the next one at 1366', async ({page}) => {
  await openStory(page, 'components-organisms-condition-builder--default', {width: 1366});
  const overlaps = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const row = host.shadowRoot.querySelector('.row');
    const boxes = ['.field', '.op', '.val'].map((sel) => row.querySelector(sel)?.getBoundingClientRect()).filter(Boolean);
    return boxes.slice(1).map((box, i) => box.left - boxes[i].right);
  });
  expect(overlaps.length).toBe(2);
  for (const gap of overlaps) expect(gap).toBeGreaterThanOrEqual(7);
});
