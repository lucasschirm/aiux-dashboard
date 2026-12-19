import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-select-field';
const field = (page) => page.locator(HOST);

test('The label is associated with the select and shows the selected option', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--default');
  const select = field(page).getByLabel('Date range');
  await expect(select).toHaveValue('28');
  await expect(select.locator('option')).toHaveCount(4);
});

test('Changing the selection emits change with name and value', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--default');
  const changes = await captureEvents(page, 'dbp-select-field:change');
  await field(page).getByLabel('Date range').selectOption('90');
  expect(await changes()).toEqual([{name: 'period', value: '90'}]);
});

test('The select takes keyboard focus with a visible ring', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--default');
  const select = field(page).getByLabel('Date range');
  await tabTo(page, select);
  expect(await select.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Empty with a placeholder shows the placeholder option', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--empty');
  const select = field(page).getByLabel('Source system');
  await expect(select).toHaveValue('');
  await expect(select.locator('option').first()).toHaveText('Select a value…');
});

test('Required and error are wired to the select', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--with-error');
  const select = field(page).getByLabel('Priority');
  await expect(select).toHaveAttribute('aria-required', 'true');
  await expect(select).toHaveAttribute('aria-invalid', 'true');
  await expect(select).toHaveAccessibleDescription('Choose a priority before saving the widget.');
  await expect(field(page).getByText('Choose a priority before saving the widget.')).toBeVisible();
});

test('A hint is the accessible description', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--with-hint');
  await expect(field(page).getByLabel('Date range')).toHaveAccessibleDescription('Applies to every card on this page.');
});

test('Disabled blocks changes', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--disabled');
  await expect(field(page).getByLabel('Intent sub-category')).toBeDisabled();
});

test('WithInfo opens a help popover that names the field', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--with-info');
  const trigger = field(page).getByRole('button', {name: 'About Resolution rate'});
  await trigger.click();
  await expect(page.getByText('Resolved conversations divided by all answered conversations', {exact: false})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('The error is announced as an alert', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--with-error');
  await expect(field(page).getByRole('alert')).toContainText('Choose a priority before saving the widget.');
});

test('The selected text keeps clear of the chevron (end padding)', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--long-text', {width: 320});
  const select = field(page).getByLabel('Escalation path used when the first-line agent cannot resolve the conversation');
  const style = await select.evaluate((el) => {
    const s = getComputedStyle(el);
    return {padding: parseFloat(s.paddingInlineEnd), overflow: s.textOverflow};
  });
  expect(style.padding).toBeGreaterThanOrEqual(40);
  expect(style.overflow).toBe('ellipsis');
});

test('The required marker is titled Required', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--required');
  const marker = field(page).locator('label span[aria-hidden="true"]');
  await expect(marker).toHaveText('*');
  await expect(marker).toHaveAttribute('title', 'Required');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('The select is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--default', {width: 320});
  const box = await field(page).getByLabel('Date range').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('A 240px column at 1280px keeps the select at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-select-field--default', {width: 1280});
  await field(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await field(page).locator('.target').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await field(page).locator('.target').boundingBox()).height).toBeLessThan(44);
});
