import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-tag-input';
const host = (page) => page.locator(HOST);
const input = (page) => host(page).getByRole('combobox', {name: 'Intents'});
const remove = (page, tag) => host(page).getByRole('button', {name: `Remove ${tag}`});
const listbox = (page) => host(page).getByRole('listbox');

test('Each chip shows its tag and a remove button of at least 24px', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default');
  await expect(host(page).getByText('resume_course', {exact: true})).toBeVisible();
  const box = await remove(page, 'resume_course').boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(24);
  expect(box.height).toBeGreaterThanOrEqual(24);
});

test('Removing a chip emits the remaining tags and keeps focus on the next chip', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  const changes = await captureEvents(page, 'dbp-tag-input:change');
  await remove(page, 'resume_course').click();
  expect(await changes()).toEqual([{value: ['credits_expiry']}]);
  await expect(remove(page, 'credits_expiry')).toBeFocused();
});

test('Removing the last chip moves focus to the input', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default');
  await remove(page, 'resume_course').click();
  await expect(input(page)).toBeFocused();
});

test('Enter on a focused remove button removes the chip and moves focus to the next chip', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  const changes = await captureEvents(page, 'dbp-tag-input:change');
  await tabTo(page, remove(page, 'resume_course'));
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([{value: ['credits_expiry']}]);
  await expect(remove(page, 'credits_expiry')).toBeFocused();
});

test('Space on a focused remove button removes the chip and keeps focus on a remaining chip', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  const changes = await captureEvents(page, 'dbp-tag-input:change');
  await tabTo(page, remove(page, 'credits_expiry'));
  await page.keyboard.press('Space');
  expect(await changes()).toEqual([{value: ['resume_course']}]);
  await expect(remove(page, 'resume_course')).toBeFocused();
});

test('Enter adds the active suggestion once and does not suggest it again', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--with-suggestions');
  const changes = await captureEvents(page, 'dbp-tag-input:change');
  await tabTo(page, input(page));
  await expect(listbox(page)).toBeVisible();
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([{value: ['resume_course', 'credits_expiry']}]);
  await expect(remove(page, 'credits_expiry')).toBeVisible();
  await expect(listbox(page).getByRole('option', {name: 'credits_expiry'})).toHaveCount(0);
});

test('Typing filters the suggestions and Escape closes them', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--with-suggestions');
  await tabTo(page, input(page));
  await input(page).fill('case');
  await expect(listbox(page).getByRole('option')).toHaveCount(1);
  await expect(listbox(page).getByRole('option', {name: 'case_status'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(listbox(page)).toBeHidden();
  await expect(input(page)).toBeFocused();
});

test('Enter at the maximum adds nothing', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  const changes = await captureEvents(page, 'dbp-tag-input:change');
  await tabTo(page, input(page));
  await input(page).fill('exam');
  await page.keyboard.press('Enter');
  expect(await changes()).toEqual([]);
  await expect(host(page).getByRole('status')).toHaveText('Maximum of 2 tags reached');
});

test('Backspace on an empty input focuses the last chip remove button', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  await tabTo(page, input(page));
  await page.keyboard.press('Backspace');
  await expect(remove(page, 'credits_expiry')).toBeFocused();
});

test('At the maximum no suggestions are offered and a status says so', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  await tabTo(page, input(page));
  await input(page).fill('exam');
  await expect(listbox(page)).toBeHidden();
  await expect(host(page).getByRole('status')).toHaveText('Maximum of 2 tags reached');
});

test('A maximum of one reads "Maximum of 1 tag reached"', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--at-max');
  await setProps(page, {max: 1});
  await expect(host(page).getByRole('status')).toHaveText('Maximum of 1 tag reached');
});

test('Empty story renders its label and an input', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--empty');
  await expect(host(page).getByText('Intents', {exact: true})).toBeVisible();
  await expect(input(page)).toBeVisible();
});

test('The tag box shows a visible focus ring when the input has keyboard focus', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default');
  await tabTo(page, input(page));
  expect(await host(page).locator('.ti-box').evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The input and the remove buttons are at least 44px tall at 390px', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default', {width: 390});
  const field = await input(page).boundingBox();
  expect(field.height).toBeGreaterThanOrEqual(44);
  const removeBox = await remove(page, 'resume_course').boundingBox();
  expect(removeBox.height).toBeGreaterThanOrEqual(44);
});

test('The active suggestion uses the selected-item colours in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-tag-input--with-suggestions');
  const activeBg = await listbox(page).getByRole('option').nth(0).evaluate((el) => getComputedStyle(el).backgroundColor);
  const idleBg = await listbox(page).getByRole('option').nth(1).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(activeBg).not.toBe(idleBg);
});

test('Long tags stay inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--long-text', {width: 320});
  await expect(host(page).getByText('resume_course_after_a_long_break', {exact: false})).toBeVisible();
  await expectNoOverflow(page, '.ti-box');
});

test('Required marks the label with a visible asterisk and sets aria-required', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default');
  await setProps(page, {required: true});
  await expect(host(page).locator('.ti-label')).toContainText('*');
  await expect(input(page)).toHaveAttribute('aria-required', 'true');
});

test('An error sets aria-invalid, describes the input with the error and is announced', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default');
  await setProps(page, {required: true, error: 'Intents is required'});
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  const errorId = await input(page).getAttribute('aria-describedby');
  await expect(host(page).locator(`[id="${errorId.split(' ')[0]}"]`)).toHaveText('Intents is required');
  await expect(host(page).getByRole('alert').filter({hasText: 'Intents is required'})).toHaveCount(1);
});

test('A hint is shown and described by the input', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default');
  await setProps(page, {hint: 'Pick one or more intents.'});
  await expect(input(page)).toHaveAccessibleDescription('Pick one or more intents.');
});

test('Desktop height is kept inside a narrow wrapper at 1280px', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--default', {width: 1280});
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.style.width = '240px';
  });
  expect((await input(page).boundingBox()).height).toBeLessThan(44);
});

test('Required story marks the label, sets aria-required and describes the input with its hint', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--required');
  await expect(host(page).locator('.ti-label')).toContainText('*');
  await expect(input(page)).toHaveAttribute('aria-required', 'true');
  await expect(input(page)).toHaveAccessibleDescription('Pick one or more intents.');
});

test('WithError story is aria-invalid and announces the error', async ({page}) => {
  await openStory(page, 'components-molecules-tag-input--with-error');
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(host(page).getByRole('alert').filter({hasText: 'Intents is required'})).toHaveCount(1);
});

test('The tag label matches the text-field label type', async ({page}) => {
  const labelType = (locator) =>
    locator.evaluate((el) => {
      const s = getComputedStyle(el);
      return {size: s.fontSize, weight: s.fontWeight};
    });
  await openStory(page, 'components-molecules-text-field--default');
  const text = await labelType(page.locator('x-2350307-dashboar-dashboard-boilerplate-text-field').locator('label').first());
  await openStory(page, 'components-molecules-tag-input--default');
  expect(await labelType(host(page).locator('.ti-label'))).toEqual(text);
});
