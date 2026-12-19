import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-removable-pill';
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

test('Default shows the label and a remove button named after it', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--default');
  await expect(host(page).getByText('State: Open', {exact: true})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Remove filter State: Open'})).toBeVisible();
});

test('The label has a title with the full text', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--long-text', {width: 320});
  await expect(host(page).locator('span[title]').first()).toHaveAttribute(
    'title',
    'Assignment group: Enterprise Service Desk Tier 2 escalations for priority-one incidents'
  );
});

test('The focused remove button shows a visible focus ring', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--default');
  const remove = host(page).getByRole('button', {name: 'Remove filter State: Open'});
  await tabTo(page, remove);
  await expectFocusRing(remove);
});

test('Enter and Space on the remove button fire the remove event once each with the value', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--default');
  const removes = await captureEvents(page, 'dbp-removable-pill:remove');
  await tabTo(page, host(page).getByRole('button', {name: 'Remove filter State: Open'}));
  await page.keyboard.press('Enter');
  expect(await removes()).toEqual([{value: 'state'}]);
  await page.keyboard.press('Space');
  expect(await removes()).toHaveLength(2);
});

test('A mouse click on the remove button emits the remove event with the value', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--default');
  const removes = await captureEvents(page, 'dbp-removable-pill:remove');
  await host(page).getByRole('button', {name: 'Remove filter State: Open'}).click();
  expect(await removes()).toEqual([{value: 'state'}]);
});

test('The remove button is at least 24x24 on desktop', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--default', {width: 1280});
  const box = await host(page).locator('button').boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(24);
  expect(box.height).toBeGreaterThanOrEqual(24);
});

test('The remove button is at least 44x44 at 320px and the whole pill stays within 48px tall', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--long-text', {width: 320});
  const box = await host(page).locator('button').boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  const pill = await host(page).locator('.pill').boundingBox();
  expect(pill.height).toBeLessThanOrEqual(48);
});

test('Locked pill has no button and a text alternative for the lock icon', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--locked');
  await expect(host(page).locator('button')).toHaveCount(0);
  await expect(host(page).getByText('Locked filter', {exact: true})).toBeAttached();
  await expect(host(page).getByText('Scope: Global', {exact: true})).toBeVisible();
});

test('The lock icon is hidden from assistive technology', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--locked');
  await expect(host(page).locator('[aria-hidden="true"] svg')).toHaveCount(1);
});

test('A locked pill has no remove button reachable by Tab', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--locked');
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('Tab');
  }
  const focusedInside = await host(page).evaluate((el) => el.shadowRoot.activeElement !== null);
  expect(focusedInside).toBe(false);
});

test('An empty label still renders a remove button without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-removable-pill--default');
  await setProps(page, {label: ''});
  await expect(host(page).locator('button')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--long-text', {width: 320});
  await expectNoOverflow(page, '.pill');
});

test('focus() moves focus to the remove button', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--default');
  await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.focus());
  await expect(host(page).getByRole('button', {name: 'Remove filter State: Open'})).toBeFocused();
});

test('focus() on a locked pill focuses the pill itself', async ({page}) => {
  await openStory(page, 'components-atoms-removable-pill--locked');
  await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.focus());
  await expect(host(page).locator('.pill')).toBeFocused();
});
