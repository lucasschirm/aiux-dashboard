import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-toggle-pill';
const host = (page) => page.locator(HOST);

// The focus ring must be drawn: outline-style is set and the width is not zero.
async function expectFocusRing(locator) {
  const outline = await locator.evaluate((el) => {
    const style = getComputedStyle(el);
    return {outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth};
  });
  expect(outline.outlineStyle).not.toBe('none');
  expect(outline.outlineWidth).not.toBe('0px');
}

test('Default is a button with aria-pressed and visible label', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--default');
  const pill = host(page).getByRole('button', {name: 'All'});
  await expect(pill).toBeVisible();
  await expect(pill).toHaveAttribute('aria-pressed', 'false');
  await expect(host(page).getByRole('radio')).toHaveCount(0);
});

test('The focused pill shows a visible focus ring', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--default');
  const pill = host(page).getByRole('button', {name: 'All'});
  await tabTo(page, pill);
  await expectFocusRing(pill);
});

test('Enter and Space fire the toggle event once each with value and requested state', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--default');
  const toggles = await captureEvents(page, 'dbp-toggle-pill:toggle');
  await tabTo(page, host(page).getByRole('button', {name: 'All'}));
  await page.keyboard.press('Enter');
  expect(await toggles()).toEqual([{value: 'all', pressed: true}]);
  await page.keyboard.press('Space');
  expect(await toggles()).toHaveLength(2);
});

test('A mouse click fires the toggle event exactly once', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--default');
  const toggles = await captureEvents(page, 'dbp-toggle-pill:toggle');
  await host(page).getByRole('button', {name: 'All'}).click();
  expect(await toggles()).toEqual([{value: 'all', pressed: true}]);
});

test('aria-pressed changes only through the host property (controlled)', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--default');
  const pill = host(page).getByRole('button', {name: 'All'});
  await pill.click();
  await expect(pill).toHaveAttribute('aria-pressed', 'false');
  await setProps(page, {pressed: true});
  await expect(pill).toHaveAttribute('aria-pressed', 'true');
});

test('A selected pill uses the primary variant and not the neutral active class', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--states');
  const pill = host(page).locator('button');
  await expect(pill).toHaveClass(/aiux-pill-primary/);
  await expect(pill).not.toHaveClass(/aiux-pill-active/);
  await setProps(page, {pressed: false});
  await expect(pill).not.toHaveClass(/aiux-pill-primary/);
});

test('States: a pressed pill exposes aria-pressed true', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--states');
  await expect(host(page).getByRole('button', {name: 'Mine'})).toHaveAttribute('aria-pressed', 'true');
});

test('WithCount exposes the count visually and as "{0} results" to assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--with-count');
  const pill = host(page).getByRole('button', {name: 'Faulted 44 results'});
  await expect(pill).toBeVisible();
  await expect(pill.locator('.pill-count')).toHaveText('44');
  await expect(pill.locator('.pill-count')).toHaveAttribute('aria-hidden', 'true');
});

test('An unselected count is muted: its colour differs from the label colour', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--with-count');
  await setProps(page, {pressed: false});
  const colours = await host(page).locator('button').evaluate((button) => ({
    label: getComputedStyle(button).color,
    count: getComputedStyle(button.querySelector('.pill-count')).color
  }));
  expect(colours.count).not.toBe(colours.label);
});

test('A selected count inherits the selected label colour', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--with-count');
  const colours = await host(page).locator('button').evaluate((button) => ({
    label: getComputedStyle(button).color,
    count: getComputedStyle(button.querySelector('.pill-count')).color
  }));
  expect(colours.count).toBe(colours.label);
});

test('Forced colours: a selected pill has a different background and its count inherits the label colour', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-atoms-toggle-pill--with-count');
  const pill = host(page).locator('button');
  const selected = await pill.evaluate((el) => getComputedStyle(el).backgroundColor);
  const selectedColours = await pill.evaluate((button) => ({
    label: getComputedStyle(button).color,
    count: getComputedStyle(button.querySelector('.pill-count')).color
  }));
  expect(selectedColours.count).toBe(selectedColours.label);
  await setProps(page, {pressed: false});
  const unselected = await pill.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(selected).not.toBe(unselected);
});

test('A null count renders no count element', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--with-count');
  await setProps(page, {count: null});
  await expect(host(page).locator('.pill-count')).toHaveCount(0);
});

test('A truncated label has a title with the full label', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--long-text', {width: 320});
  const label = host(page).locator('span[title]').first();
  await expect(label).toHaveAttribute(
    'title',
    'Assigned to my team and waiting on a response from an external vendor queue'
  );
});

test('Radio mode uses role radio with aria-checked and no aria-pressed', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--radio');
  const radio = host(page).getByRole('radio', {name: 'Handoff 23 results'});
  await expect(radio).toHaveAttribute('aria-checked', 'true');
  await expect(radio).not.toHaveAttribute('aria-pressed', /.*/);
});

test('Clicking an already-checked radio emits pressed true, never unchecking itself', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--radio');
  const toggles = await captureEvents(page, 'dbp-toggle-pill:toggle');
  await host(page).getByRole('radio', {name: 'Handoff 23 results'}).click();
  expect(await toggles()).toEqual([{value: 'handoff', pressed: true}]);
});

test('A count of one reads "1 result" to assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--with-count');
  await setProps(page, {count: 1});
  const pill = host(page).getByRole('button', {name: 'Faulted 1 result'});
  await expect(pill).toBeVisible();
  await expect(pill.locator('.pill-count')).toHaveText('1');
});

test('Empty label with a zero count still renders a named, focusable button', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-toggle-pill--default');
  await setProps(page, {label: '', count: 0});
  const pill = host(page).getByRole('button', {name: '0 results'});
  await tabTo(page, pill);
  expect(errors).toEqual([]);
});

test('LongText stays inside a 320px viewport and is at least 44px tall', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--long-text', {width: 320});
  await expectNoOverflow(page, 'button');
  const box = await host(page).locator('button').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('tab-stop false takes the chip out of the tab order; focus() still focuses it', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--radio');
  const pill = host(page).getByRole('radio').first();
  await expect(pill).not.toHaveAttribute('tabindex');
  await setProps(page, {tabStop: false});
  await expect(pill).toHaveAttribute('tabindex', '-1');
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.focus();
  });
  await expect(pill).toBeFocused();
});

test('tab-stop is property-only: the attribute does not change the tab order', async ({page}) => {
  await openStory(page, 'components-atoms-toggle-pill--radio');
  const pill = host(page).getByRole('radio').first();
  await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.setAttribute('tab-stop', 'false'));
  await expect(pill).not.toHaveAttribute('tabindex');
});
