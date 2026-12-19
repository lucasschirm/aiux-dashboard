import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-text-field';
const field = (page) => page.locator(HOST);

test('The label is associated with the input', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--default');
  const input = field(page).getByLabel('Short description');
  await expect(input).toHaveValue('SSO sign-in fails after the password reset');
  await expect(input).toHaveAttribute('name', 'short_description');
});

test('Required marks the field with aria-required and a visible asterisk', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--required');
  const input = field(page).getByLabel('Title');
  await expect(input).toHaveAttribute('aria-required', 'true');
  const marker = field(page).locator('label span[aria-hidden="true"]');
  await expect(marker).toHaveText('*');
  await expect(marker).toHaveAttribute('title', 'Required');
});

test('An error sets aria-invalid and is the accessible description', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--with-error');
  const input = field(page).getByLabel('Title');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription('Shorten the title to 80 characters or fewer. It is now 88.');
  await expect(input).toHaveClass(/aiux-input-error/);
  await expect(field(page).getByText('Shorten the title to 80 characters or fewer. It is now 88.')).toBeVisible();
});

test('A hint is the accessible description when there is no error', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--with-hint');
  const input = field(page).getByLabel('Endpoint URL');
  await expect(input).not.toHaveAttribute('aria-invalid', /.*/);
  await expect(input).toHaveAccessibleDescription('Must be an absolute https URL.');
});

test('Typing emits input with the name and value, and blur emits change', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--empty');
  const inputs = await captureEvents(page, 'dbp-text-field:input');
  const changes = await captureEvents(page, 'dbp-text-field:change');
  const input = field(page).getByLabel('Source system');
  await input.fill('ServiceNow');
  expect(await inputs()).toEqual([{name: 'source', value: 'ServiceNow'}]);
  await input.blur();
  expect(await changes()).toEqual([{name: 'source', value: 'ServiceNow'}]);
});

test('The control takes keyboard focus with a visible ring', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--default');
  const input = field(page).getByLabel('Short description');
  await tabTo(page, input);
  expect(await input.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Disabled blocks editing', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--disabled');
  await expect(field(page).getByLabel('Record ID')).toBeDisabled();
});

test('Multiline renders a textarea with the given rows', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--multiline');
  const area = field(page).getByLabel('Work notes');
  expect(await area.evaluate((el) => el.tagName)).toBe('TEXTAREA');
  await expect(area).toHaveAttribute('rows', '4');
});

test('Mono uses the monospace class', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--mono');
  await expect(field(page).getByLabel('Eligibility')).toHaveClass(/font-mono/);
});

test('Empty shows the label and an empty control', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--empty');
  await expect(field(page).getByLabel('Source system')).toHaveValue('');
});

test('The error is announced as an alert', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--with-error');
  await expect(field(page).getByRole('alert')).toContainText('Shorten the title to 80 characters or fewer. It is now 88.');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('The control is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--default', {width: 320});
  const box = await field(page).getByLabel('Short description').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Setting an error later marks the field invalid', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--default');
  await setProps(page, {error: 'Enter a title.'});
  await expect(field(page).getByLabel('Short description')).toHaveAttribute('aria-invalid', 'true');
});

test('A 240px column at 1280px keeps the control at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-text-field--default', {width: 1280});
  await field(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await field(page).locator('.target').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await field(page).locator('.target').boundingBox()).height).toBeLessThan(44);
});
