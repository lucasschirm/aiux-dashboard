import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-icon-button';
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

test('Default is a native button named by its label with visible text', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  const button = host(page).getByRole('button', {name: 'Add filter'});
  await expect(button).toBeVisible();
  await expect(button).toHaveText('Add filter');
  await expect(host(page).locator('button')).toHaveClass(/aiux-btn-soft/);
});

test('The host itself has no role; the native button carries the semantics', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  await expect(host(page)).not.toHaveAttribute('role', /.*/);
  await expect(host(page).locator('button')).toHaveCount(1);
});

test('The focused button shows a visible focus ring', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  const button = host(page).getByRole('button', {name: 'Add filter'});
  await tabTo(page, button);
  await expectFocusRing(button);
});

test('The focused link shows a visible focus ring', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {href: '#logs'});
  const link = host(page).getByRole('link', {name: 'Add filter'});
  await tabTo(page, link);
  await expectFocusRing(link);
});

test('Enter and Space activate the button once each and fire the click event', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  const clicks = await captureEvents(page, 'dbp-icon-button:click');
  await tabTo(page, host(page).getByRole('button', {name: 'Add filter'}));
  await page.keyboard.press('Enter');
  expect(await clicks()).toEqual([{}]);
  await page.keyboard.press('Space');
  expect(await clicks()).toHaveLength(2);
});

test('A mouse click fires the click event exactly once', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  const clicks = await captureEvents(page, 'dbp-icon-button:click');
  await host(page).getByRole('button', {name: 'Add filter'}).click();
  expect(await clicks()).toEqual([{}]);
});

test('A disabled button stays focusable and fires nothing', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--disabled');
  const clicks = await captureEvents(page, 'dbp-icon-button:click');
  const button = host(page).getByRole('button', {name: 'Delete'});
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await tabTo(page, button);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  expect(await clicks()).toEqual([]);
});

test('A host click listener does not fire when the button is disabled', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--disabled');
  await page.evaluate(() => {
    window.__hostClicks = 0;
    document.querySelector('#storybook-root').firstElementChild.addEventListener('click', () => {
      window.__hostClicks += 1;
    });
  });
  // Playwright waits on aria-disabled like a native disabled control, so force the pointer click.
  await host(page).getByRole('button', {name: 'Delete'}).click({force: true});
  expect(await page.evaluate(() => window.__hostClicks)).toBe(0);
  await setProps(page, {disabled: false});
  await host(page).getByRole('button', {name: 'Delete'}).click();
  expect(await page.evaluate(() => window.__hostClicks)).toBe(1);
});

test('aria-pressed changes only through the host property', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {pressed: false});
  const button = host(page).getByRole('button', {name: 'Add filter'});
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await setProps(page, {pressed: true});
  await expect(button).toHaveAttribute('aria-pressed', 'true');
});

test('A pressed button has a different computed background from an unpressed one', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--states');
  const button = host(page).locator('button');
  await expect(button).toHaveClass(/aiux-btn-active/);
  const pressedBackground = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
  await setProps(page, {pressed: false});
  await expect(button).not.toHaveClass(/aiux-btn-active/);
  const unpressedBackground = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pressedBackground).not.toBe(unpressedBackground);
});

test('Forced colours: pressed and unpressed buttons have different computed backgrounds', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-atoms-icon-button--states');
  const button = host(page).locator('button');
  const pressed = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
  await setProps(page, {pressed: false});
  const unpressed = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pressed).not.toBe(unpressed);
});

test('pressed and expanded left null omit their aria attributes', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  const button = host(page).locator('button');
  await expect(button).not.toHaveAttribute('aria-pressed', /.*/);
  await expect(button).not.toHaveAttribute('aria-expanded', /.*/);
});

test('States: expanded and haspopup reach the button', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--expanded');
  const menu = host(page).getByRole('button', {name: 'More actions'});
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toHaveAttribute('aria-haspopup', 'menu');
});

test('Without show-label the button has no visible text but keeps its name and tooltip', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {showLabel: false});
  const button = host(page).locator('button');
  await expect(button).toHaveAttribute('aria-label', 'Add filter');
  await expect(button).toHaveAttribute('title', 'Add filter');
  await expect(button).toHaveText('');
  await expect(button).toHaveClass(/aiux-btn-square/);
});

test('Icon-only mode is at least 44x44 at 320px', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default', {width: 320});
  await setProps(page, {showLabel: false});
  const box = await host(page).locator('button').boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('An empty label and icon render without errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {label: '', icon: '', showLabel: true});
  await expect(host(page).locator('button')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('An href renders a focusable link without aria-pressed', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {href: '#logs', pressed: true});
  const link = host(page).getByRole('link', {name: 'Add filter'});
  await expect(link).toHaveAttribute('href', '#logs');
  await expect(link).not.toHaveAttribute('aria-pressed', /.*/);
});

test('An unsafe href (javascript:) renders a button and no href', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {href: 'javascript:alert(1)'});
  await expect(host(page).getByRole('button', {name: 'Add filter'})).toBeVisible();
  await expect(host(page).getByRole('link')).toHaveCount(0);
  // The icon's SVG <use href> sprite reference is not a link; no anchor or button may carry the href.
  await expect(host(page).locator('a[href], button[href]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('A disabled link does not navigate', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--default');
  await setProps(page, {href: '#logs', disabled: true});
  const before = page.url();
  const link = host(page).getByRole('link', {name: 'Add filter'});
  await tabTo(page, link);
  await page.keyboard.press('Enter');
  expect(page.url()).toBe(before);
  expect(page.url()).not.toContain('#logs');
});

test('Sizes: the extra small button keeps a 24px target on desktop', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--sizes');
  const box = await host(page).locator('button').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(24);
});

test('LongText stays inside a 320px viewport and is at least 44px tall', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--long-text', {width: 320});
  await expectNoOverflow(page, 'button');
  const box = await host(page).locator('button').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('GhostError is an error-coloured ghost button, distinct from Ghost', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--ghost-error');
  const button = host(page).locator('button');
  await expect(button).toHaveText('Delete');
  const errorColour = await button.evaluate((el) => getComputedStyle(el).color);
  await setProps(page, {variant: 'ghost'});
  const ghostColour = await button.evaluate((el) => getComputedStyle(el).color);
  expect(errorColour).not.toBe(ghostColour);
});

test('GhostError keeps its focus ring and 44px target at 320px', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--ghost-error', {width: 320});
  const button = host(page).locator('button');
  await tabTo(page, button);
  await expectFocusRing(button);
  const box = await button.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('A pressed GhostError uses the pressed inverse colours, not the error colour', async ({page}) => {
  await openStory(page, 'components-atoms-icon-button--ghost-error');
  const button = host(page).locator('button');
  // Read colours only after CSS transitions settle, so mid-fade values are not compared.
  const settled = () => button.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
    const style = getComputedStyle(el);
    return {color: style.color, background: style.backgroundColor};
  });
  await setProps(page, {pressed: true});
  const pressedError = await settled();
  await setProps(page, {variant: 'ghost', pressed: true});
  const pressedGhost = await settled();
  expect(pressedError.color).toBe(pressedGhost.color);
  expect(pressedError.background).toBe(pressedGhost.background);
  await setProps(page, {variant: 'ghost-error', pressed: false});
  expect((await settled()).color).not.toBe(pressedError.color);
});
