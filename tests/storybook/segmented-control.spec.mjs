import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-segmented-control';
const control = (page) => page.locator(HOST);
const group = (page, name = 'Density') => control(page).getByRole('group', {name});

test('The options form a named group with exactly one pressed option', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  await expect(group(page)).toBeVisible();
  await expect(group(page).getByRole('button', {name: 'Comfy', pressed: true})).toHaveCount(1);
  await expect(group(page).locator('[aria-pressed="true"]')).toHaveCount(1);
});

test('Box and Join use the tabs-box and join classes', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--box');
  await expect(group(page)).toHaveClass(/aiux-tabs-box/);
  await openStory(page, 'components-molecules-segmented-control--join');
  await expect(group(page, 'Feed presentation')).toHaveClass(/aiux-join/);
});

test('Choosing another option emits change and moves the pressed state', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  const changes = await captureEvents(page, 'dbp-segmented-control:change');
  await group(page).getByRole('button', {name: 'Cozy'}).click();
  expect(await changes()).toEqual([{value: 'cozy'}]);
  await expect(group(page).getByRole('button', {name: 'Cozy'})).toHaveAttribute('aria-pressed', 'true');
  await expect(group(page).getByRole('button', {name: 'Comfy'})).toHaveAttribute('aria-pressed', 'false');
});

test('Choosing the already-pressed option emits nothing', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  const changes = await captureEvents(page, 'dbp-segmented-control:change');
  await group(page).getByRole('button', {name: 'Comfy'}).click();
  expect(await changes()).toHaveLength(0);
});

test('Tab moves between options and Space presses the focused option', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  const changes = await captureEvents(page, 'dbp-segmented-control:change');
  const comfy = group(page).getByRole('button', {name: 'Comfy'});
  const normal = group(page).getByRole('button', {name: 'Normal'});
  await tabTo(page, comfy);
  await page.keyboard.press('Tab');
  await expect(normal).toBeFocused();
  await page.keyboard.press('Space');
  await expect(normal).toHaveAttribute('aria-pressed', 'true');
  expect(await changes()).toEqual([{value: 'normal'}]);
});

test('Enter presses the focused option', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  const cozy = group(page).getByRole('button', {name: 'Cozy'});
  await cozy.focus();
  await page.keyboard.press('Enter');
  await expect(cozy).toHaveAttribute('aria-pressed', 'true');
});

test('Focus ring is visible on an option', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  const cozy = group(page).getByRole('button', {name: 'Cozy'});
  await tabTo(page, group(page).getByRole('button', {name: 'Comfy'}));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(cozy).toBeFocused();
  expect(await cozy.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Pressed option differs from unpressed under forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-segmented-control--default');
  const pressed = group(page).getByRole('button', {name: 'Comfy'});
  const unpressed = group(page).getByRole('button', {name: 'Normal'});
  const styles = async (locator) =>
    locator.evaluate((el) => {
      const s = getComputedStyle(el);
      return {background: s.backgroundColor, color: s.color, forced: s.forcedColorAdjust};
    });
  const on = await styles(pressed);
  const off = await styles(unpressed);
  expect(on.forced).toBe('none');
  expect(on.background).not.toBe(off.background);
});

test('IconOnly buttons are named and titled by their label', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--icon-only');
  const table = group(page, 'Presentation').getByRole('button', {name: 'Table'});
  await expect(table).toHaveAttribute('title', 'Table');
  await expect(table).toHaveAttribute('aria-pressed', 'true');
  await expect(group(page, 'Presentation').getByRole('button')).toHaveCount(3);
});

test('WithCounts shows the count inside each option', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--with-counts');
  await expect(group(page, 'Data source').getByRole('button', {name: 'Agents'})).toContainText('12,480');
});

test('No options renders an empty group without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-segmented-control--default');
  await setProps(page, {options: []});
  await expect(group(page).getByRole('button')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--long-text', {width: 320});
  await expectNoOverflow(page, '.group');
});

test('Each option is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default', {width: 320});
  for (const name of ['Comfy', 'Normal', 'Cozy']) {
    const box = await group(page).getByRole('button', {name}).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test('An unknown value presses the first option, and choosing it emits nothing', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default');
  await setProps(page, {value: 'nope'});
  const changes = await captureEvents(page, 'dbp-segmented-control:change');
  await expect(group(page).getByRole('button', {name: 'Comfy'})).toHaveAttribute('aria-pressed', 'true');
  await expect(group(page).locator('[aria-pressed="true"]')).toHaveCount(1);
  await group(page).getByRole('button', {name: 'Comfy'}).click();
  expect(await changes()).toHaveLength(0);
  await group(page).getByRole('button', {name: 'Normal'}).click();
  expect(await changes()).toEqual([{value: 'normal'}]);
});

test('The pressed join option has a stronger fill than the others in light and dark', async ({page}) => {
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme: scheme});
    await openStory(page, 'components-molecules-segmented-control--join');
    const bg = (name) => group(page, 'Feed presentation').getByRole('button', {name}).evaluate((el) => getComputedStyle(el).backgroundColor);
    const pressed = await bg('Cards');
    const unpressed = await bg('Table');
    expect(pressed, scheme).not.toBe(unpressed);
  }
});

test('Join buttons are joined items', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--join');
  await expect(group(page, 'Feed presentation').getByRole('button').first()).toHaveClass(/aiux-join-item/);
});

test('Stretch fills the row with equal-width options on a phone', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--stretch', {width: 390});
  const groupBox = await group(page).boundingBox();
  const hostBox = await control(page).boundingBox();
  expect(Math.abs(groupBox.width - hostBox.width)).toBeLessThanOrEqual(1);
  const widths = await group(page)
    .getByRole('button')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  expect(widths).toHaveLength(3);
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
});

test('A 240px column at 1280px keeps the options at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default', {width: 1280});
  await control(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await control(page).locator('.option').first().boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await control(page).locator('.option').first().boundingBox()).height).toBeLessThan(44);
});

test('Inside an inline-flex parent the control keeps a non-zero width', async ({page}) => {
  await openStory(page, 'components-molecules-segmented-control--default', {width: 1280});
  await expect(control(page).getByRole('group', {name: 'Density'})).toBeVisible();
  const width = await control(page).evaluate((el) => {
    const parent = document.createElement('div');
    parent.style.display = 'inline-flex';
    el.replaceWith(parent);
    parent.appendChild(el);
    return el.getBoundingClientRect().width;
  });
  expect(width).toBeGreaterThan(0);
});
