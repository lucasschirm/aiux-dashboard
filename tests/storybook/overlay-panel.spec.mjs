import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';
const host = (page) => page.locator(HOST);
const dialog = (page) => host(page).locator('dialog');
const closeButton = (page) => host(page).getByRole('button', {name: 'Close'});

// True when the focused element (searched through shadow roots) is inside the host.
async function focusIsInside(page) {
  return page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    // Walk up through light DOM (parentNode) and shadow roots (host).
    let node = el;
    while (node) {
      if (node === host) return true;
      node = node.parentNode || node.host || null;
    }
    return false;
  });
}

// Label of the element that holds focus, searched through shadow roots.
async function focusedLabel(page) {
  return page.evaluate(() => {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    if (el.tagName === 'DIV') return 'DIV';
    return el.getAttribute('aria-label') || el.textContent.trim() || el.tagName;
  });
}

async function openerFocus(page) {
  await setProps(page, {open: false});
  await page.evaluate(() => {
    const opener = document.createElement('button');
    opener.id = 'overlay-opener';
    opener.type = 'button';
    opener.textContent = 'Open detail';
    document.body.append(opener);
    opener.focus();
  });
  await setProps(page, {open: true});
}

test('Open renders a native modal dialog named by its heading', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default');
  await expect(host(page).getByRole('dialog', {name: 'Widget detail'})).toBeVisible();
  expect(await dialog(page).evaluate((d) => d.open && d.matches(':modal'))).toBe(true);
  await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
  await expect(host(page).getByText('Leaderboard widget · boost tier 2')).toBeVisible();
});

test('Focus moves to the first focusable element on open', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default');
  await expect(closeButton(page)).toBeFocused();
});

test('Escape requests close with reason escape and the host closes the panel', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  await page.keyboard.press('Escape');
  expect(await events()).toEqual([{reason: 'escape'}]);
  // The panel stays open until the host sets open to false.
  expect(await dialog(page).evaluate((d) => d.open)).toBe(true);
  await setProps(page, {open: false});
  expect(await dialog(page).evaluate((d) => d.open)).toBe(false);
});

test('A native close while open is true emits escape once, and a later open=true reopens the dialog', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  await dialog(page).evaluate((d) => d.close());
  await expect.poll(async () => events()).toEqual([{reason: 'escape'}]);
  expect(await dialog(page).evaluate((d) => d.open)).toBe(false);
  // The host closes in response (open false), then reopens (open true): the dialog must show again.
  await setProps(page, {open: false});
  await setProps(page, {open: true});
  await expect(host(page).getByRole('dialog', {name: 'Widget detail'})).toBeVisible();
  expect(await dialog(page).evaluate((d) => d.open && d.matches(':modal'))).toBe(true);
  // The reopen itself is not a close request.
  expect(await events()).toEqual([{reason: 'escape'}]);
});

test('A host close does not emit a close request', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  await setProps(page, {open: false});
  await expect.poll(async () => dialog(page).evaluate((d) => d.open)).toBe(false);
  // The close event is queued after the close; wait for a frame so it has dispatched before reading.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  expect(await events()).toEqual([]);
});

test('A press and release on the scrim requests close with reason scrim', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  await page.mouse.click(10, 10);
  expect(await events()).toEqual([{reason: 'scrim'}]);
});

test('A click inside the panel does not close it', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  await host(page).getByText('The widget uses the last thirty days').click();
  expect(await events()).toEqual([]);
  expect(await dialog(page).evaluate((d) => d.open)).toBe(true);
});

test('A drag that starts inside the panel and ends on the scrim does not close it', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  const text = await host(page).getByText('The widget uses the last thirty days').boundingBox();
  await page.mouse.move(text.x + 10, text.y + 5);
  await page.mouse.down();
  await page.mouse.move(10, 10, {steps: 5});
  await page.mouse.up();
  expect(await events()).toEqual([]);
  expect(await dialog(page).evaluate((d) => d.open)).toBe(true);
});

test('The close button requests close with reason button once', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const events = await captureEvents(page, 'dbp-overlay-panel:close');
  await closeButton(page).click();
  expect(await events()).toEqual([{reason: 'button'}]);
});

test('closeLabel renames the close button', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  await setProps(page, {closeLabel: 'Dismiss'});
  await expect(host(page).getByRole('button', {name: 'Dismiss'})).toBeVisible();
  await expect(closeButton(page)).toHaveCount(0);
});

test('The close button is at least 44px tall at 320px and shows a focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer', {width: 320});
  const box = await closeButton(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await closeButton(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Tab stays inside the panel', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--with-footer');
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    expect(await focusIsInside(page)).toBe(true);
  }
});

test('Shift+Tab from the first control wraps to the last one', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--with-footer');
  await expect(closeButton(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(host(page).getByRole('button', {name: 'Save'})).toBeFocused();
});

test('Header-extra actions come before the close button in the focus order', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--with-header-extra');
  const edit = host(page).getByRole('button', {name: 'Edit'});
  await expect(edit).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(closeButton(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(edit).toBeFocused();
});

test('Focus returns to the opener when the panel closes', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  await openerFocus(page);
  await expect(closeButton(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await setProps(page, {open: false});
  await expect(page.locator('#overlay-opener')).toBeFocused();
});

test('Auto placement is a sheet at 390px and a drawer at 1280px', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default', {width: 390});
  const sheet = await host(page).locator('.panel').boundingBox();
  expect(sheet.width).toBeCloseTo(390, 0);
  const viewport = page.viewportSize();
  expect(sheet.y + sheet.height).toBeCloseTo(viewport.height, 0);
  await expect(host(page).locator('.grip')).toBeVisible();

  await openStory(page, 'components-molecules-overlay-panel--default', {width: 1280});
  const drawer = await host(page).locator('.panel').boundingBox();
  expect(drawer.width).toBeCloseTo(520, 0);
  expect(drawer.x + drawer.width).toBeCloseTo(1280, 0);
  await expect(host(page).locator('.grip')).toHaveCount(0);
});

test('Sheet geometry: 88% max height and a 20px top radius', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--sheet', {width: 390});
  const panel = host(page).locator('.panel');
  const box = await panel.boundingBox();
  const viewport = page.viewportSize();
  expect(box.height).toBeLessThanOrEqual(viewport.height * 0.88 + 1);
  const radius = await panel.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  expect(radius).toBe('20px');
});

test('Drawer width is min(520px, 100%) at 320px and 520px at 1280px', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer', {width: 320});
  const narrow = await host(page).locator('.panel').boundingBox();
  expect(narrow.width).toBeCloseTo(320, 0);
  await openStory(page, 'components-molecules-overlay-panel--drawer', {width: 1280});
  const wide = await host(page).locator('.panel').boundingBox();
  expect(wide.width).toBeCloseTo(520, 0);
});

test('Sheet and drawer stories render their heading and content', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--sheet');
  await expect(host(page).getByRole('dialog', {name: 'Filters'})).toBeVisible();
  await openStory(page, 'components-molecules-overlay-panel--center');
  await expect(host(page).getByRole('dialog', {name: 'Delete this widget?'})).toBeVisible();
});

test('Footer buttons are slotted: 8px apart and 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--with-footer', {width: 320});
  const cancel = await host(page).getByRole('button', {name: 'Cancel'}).boundingBox();
  const save = await host(page).getByRole('button', {name: 'Save'}).boundingBox();
  expect(save.x - (cancel.x + cancel.width)).toBeCloseTo(8, 0);
  expect(cancel.height).toBeGreaterThanOrEqual(44);
  expect(save.height).toBeGreaterThanOrEqual(44);
});

test('A slotted footer link is styled as a button: no underline, inline flex, 44px at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--with-footer-link', {width: 320});
  const link = host(page).getByRole('link', {name: 'Edit widget in Admin'});
  await expect(link).toBeVisible();
  const style = await link.evaluate((el) => {
    const s = getComputedStyle(el);
    return {decoration: s.textDecorationLine, display: s.display, align: s.alignItems};
  });
  // The page's own aiux-btn class may set display: flex; the panel supplies none, underline or alignment.
  expect(['flex', 'inline-flex']).toContain(style.display);
  expect(style).toMatchObject({decoration: 'none', align: 'center'});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('The body is a focusable region only while its content overflows', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--default', {width: 1280});
  const body = host(page).locator('.body');
  await expect(body).not.toHaveAttribute('tabindex');
  await expect(body).not.toHaveAttribute('role', 'region');

});

test('Overflowing content makes the body a labelled, focusable region', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--scrolling-body', {width: 1280});
  await expect(host(page).locator('.body')).toHaveAttribute('tabindex', '0');
  await expect(host(page).locator('.body')).toHaveAttribute('role', 'region');
});

test('Long content scrolls the body while the header and footer stay visible', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--scrolling-body', {width: 1280});
  const body = host(page).locator('.body');
  const scrolls = await body.evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(scrolls).toBe(true);
  await body.evaluate((el) => {
    el.scrollTop = 400;
  });
  expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  const viewport = page.viewportSize();
  const head = await host(page).locator('.head').boundingBox();
  const foot = await host(page).locator('.foot').boundingBox();
  expect(head.y).toBeGreaterThanOrEqual(0);
  expect(foot.y + foot.height).toBeLessThanOrEqual(viewport.height);
  await expect(host(page).getByRole('button', {name: 'Save'})).toBeVisible();
});

test('Every control in slotted shadow content is reached in order, and focus wraps', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--with-focusable-content');
  const order = ['Probe one', 'Probe two', 'Alpha', 'Beta', 'DIV', 'Gamma', 'Cancel', 'Save', 'Close'];
  await expect(closeButton(page)).toBeFocused();
  for (const expected of order) {
    await page.keyboard.press('Tab');
    expect(await focusedLabel(page)).toBe(expected);
  }
  // The last stop wraps back to the first control.
  await expect(closeButton(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(host(page).getByRole('button', {name: 'Save'})).toBeFocused();
});

test('Reduced motion replaces the drawer slide with a short fade', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const moving = await host(page).locator('.panel').evaluate((el) => getComputedStyle(el).animationName);
  expect(moving).toBe('ovp-enter-end');

  await page.emulateMedia({reducedMotion: 'reduce'});
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const calm = await host(page).locator('.panel').evaluate((el) => ({
    name: getComputedStyle(el).animationName,
    duration: getComputedStyle(el).animationDuration
  }));
  expect(calm.name).toBe('ovp-fade');
  expect(calm.duration).toBe('0.15s');
});

test('Forced colours keep a visible panel border', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const border = await host(page).locator('.panel').evaluate((el) => {
    const style = getComputedStyle(el);
    return {width: style.borderTopWidth, style: style.borderTopStyle};
  });
  expect(border).toEqual({width: '1px', style: 'solid'});
});

test('An RTL drawer uses the mirrored enter keyframe', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--drawer');
  const name = () => host(page).locator('.panel').evaluate((el) => getComputedStyle(el).animationName);
  expect(await name()).toBe('ovp-enter-end');
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
  expect(await name()).toBe('ovp-enter-end-rtl');
  await page.evaluate(() => document.documentElement.removeAttribute('dir'));
});

test('Empty panel still shows its heading', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--empty');
  await expect(host(page).getByRole('heading', {name: 'Widget detail'})).toBeVisible();
});

test('LongText wraps inside a 320px viewport without horizontal scroll', async ({page}) => {
  await openStory(page, 'components-molecules-overlay-panel--long-text', {width: 320});
  await expectNoOverflow(page, '.panel');
  await expect(closeButton(page)).toBeVisible();
});
