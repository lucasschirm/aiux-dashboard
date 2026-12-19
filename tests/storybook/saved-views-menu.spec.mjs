import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-saved-views-menu';
const host = (page) => page.locator(HOST);
const trigger = (page) => host(page).getByRole('button', {name: /^View:/});
const menu = (page) => page.getByRole('menu', {name: 'Saved views'});

test('The trigger names the current view and opens a menu', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--default');
  await expect(trigger(page)).toHaveAccessibleName('View: Faulted this week');
  await expect(trigger(page)).toHaveAttribute('aria-haspopup', 'menu');
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toBeVisible();
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
});

test('Views are menu radio items with aria-checked for the current view', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--open');
  await expect(page.getByRole('menuitemradio', {name: /Faulted this week/})).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('menuitemradio', {name: /All conversations/})).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByRole('menuitem', {name: 'Save current filters as view…'})).toBeVisible();
});

test('Arrow keys move focus through the items and Escape returns it to the trigger', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--default');
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitemradio', {name: /All conversations/})).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', {name: 'Save current filters as view…'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
});

test('Choosing a view emits select with its id and closes the menu', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--open');
  const selected = await captureEvents(page, 'dbp-saved-views-menu:select');
  await page.getByRole('menuitemradio', {name: /All conversations/}).click();
  expect(await selected()).toEqual([{id: 'all'}]);
  await expect(menu(page)).toHaveCount(0);
});

test('Save current filters as view emits save', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--open');
  const saved = await captureEvents(page, 'dbp-saved-views-menu:save');
  await page.getByRole('menuitem', {name: 'Save current filters as view…'}).click();
  expect(await saved()).toHaveLength(1);
});

test('An edited (custom) state shows Custom (unsaved) in the trigger', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--custom');
  await expect(trigger(page)).toHaveAccessibleName('View: Custom (unsaved)');
});

test('A 320px trigger with a long view name has no horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Every menu radio item sits inside the role="menu" panel', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--open');
  const parents = await page.evaluate(() => {
    const menu = document.querySelector('[role="menu"][aria-label="Saved views"]');
    return [...document.querySelectorAll('[role="menuitemradio"]')].map((item) => item.closest('[role="menu"]') === menu);
  });
  expect(parents.length).toBeGreaterThan(0);
  expect(parents.every(Boolean)).toBe(true);
});

test('Home jumps to the first item and ArrowUp wraps to the save item', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--default');
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Home');
  await expect(page.getByRole('menuitemradio', {name: /All conversations/})).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', {name: 'Save current filters as view…'})).toBeFocused();
});

test('aria-checked follows the value when the host changes it', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--open');
  await setProps(page, {value: 'all'});
  await expect(page.getByRole('menuitemradio', {name: /All conversations/})).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('menuitemradio', {name: /Faulted this week/})).toHaveAttribute('aria-checked', 'false');
  await expect(trigger(page)).toHaveAccessibleName('View: All conversations');
});

test('The trigger shows a visible focus ring after keyboard focus', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--default');
  await tabTo(page, trigger(page));
  const style = await trigger(page).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(style).not.toBe('none');
});

test('A checked item uses the selected-item colours in forced colours', async ({page}) => {
  await openStory(page, 'components-organisms-saved-views-menu--open');
  await page.emulateMedia({forcedColors: 'active'});
  const background = (name) =>
    page.getByRole('menuitemradio', {name}).evaluate((el) => getComputedStyle(el).backgroundColor);
  const checked = await background(/Faulted this week/);
  const unchecked = await background(/All conversations/);
  expect(checked).not.toBe(unchecked);
});
