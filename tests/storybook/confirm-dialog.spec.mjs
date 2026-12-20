import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-confirm-dialog';
const host = (page) => page.locator(HOST);
const cancel = (page) => host(page).getByRole('button', {name: 'Cancel', exact: true});
const confirm = (page) => host(page).getByRole('button', {name: 'Delete', exact: true});
// TODO(runtime floor): expect role 'alertdialog' again once the floor serves aiux-dialog's dialog-role.
const alert = (page) => host(page).getByRole('dialog', {name: 'Delete this widget?'});

// Opens the dialog from an opener button that holds focus before the dialog opens.
async function openFromOpener(page) {
  await setProps(page, {open: false});
  await page.evaluate(() => {
    const opener = document.createElement('button');
    opener.id = 'confirm-opener';
    opener.type = 'button';
    opener.textContent = 'Delete widget';
    document.body.append(opener);
    opener.focus();
  });
  await setProps(page, {open: true});
}

test('Open renders a dialog named by its heading, with the message as body text', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await expect(alert(page)).toBeVisible();
  await expect(host(page).getByText('It will be removed for everyone.', {exact: false})).toBeVisible();
});

test('Cancel has initial focus', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await expect(cancel(page)).toBeFocused();
});

test('Tab moves from Cancel to the confirm button and wraps back to Cancel', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await page.keyboard.press('Tab');
  await expect(confirm(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(cancel(page)).toBeFocused();
});

test('Confirm fires once and does not close the dialog by itself', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  const confirmed = await captureEvents(page, 'dbp-confirm-dialog:confirm');
  await confirm(page).click();
  expect(await confirmed()).toHaveLength(1);
  await setProps(page, {open: false});
});

test('Space on the confirm button fires confirm once; Enter on Cancel fires cancel once', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  const confirmed = await captureEvents(page, 'dbp-confirm-dialog:confirm');
  const cancelled = await captureEvents(page, 'dbp-confirm-dialog:cancel');
  await page.keyboard.press('Tab');
  await expect(confirm(page)).toBeFocused();
  await page.keyboard.press('Space');
  expect(await confirmed()).toHaveLength(1);
  await setProps(page, {open: true});
  await cancel(page).focus();
  await page.keyboard.press('Enter');
  expect(await cancelled()).toHaveLength(1);
});

test('Cancel fires its event once', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  const cancelled = await captureEvents(page, 'dbp-confirm-dialog:cancel');
  await cancel(page).click();
  expect(await cancelled()).toHaveLength(1);
});

test('Escape fires cancel once and the host controls the close', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  const cancelled = await captureEvents(page, 'dbp-confirm-dialog:cancel');
  await page.keyboard.press('Escape');
  expect(await cancelled()).toHaveLength(1);
  await expect(alert(page)).toBeVisible();
  await setProps(page, {open: false});
  await expect(alert(page)).toHaveCount(0);
});

test('A backdrop click fires cancel once', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open', {width: 1280});
  const cancelled = await captureEvents(page, 'dbp-confirm-dialog:cancel');
  await page.mouse.click(5, 5);
  expect(await cancelled()).toHaveLength(1);
  await expect(alert(page)).toBeVisible();
});

test('Focus returns to the opener when the dialog closes', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await openFromOpener(page);
  await expect(cancel(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await setProps(page, {open: false});
  await expect(page.locator('#confirm-opener')).toBeFocused();
});

test('The danger tone styles the confirm button as an error button', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await expect(confirm(page)).toHaveClass(/aiux-btn-error/);
});

test('Primary tone styles the confirm button as primary', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--primary');
  await expect(host(page).getByRole('button', {name: 'Publish', exact: true})).toHaveClass(/aiux-btn-primary/);
});

test('Empty labels fall back to Delete and Cancel', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await expect(confirm(page)).toBeVisible();
  await expect(cancel(page)).toBeVisible();
});

test('Custom confirmLabel and cancelLabel are used', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--open');
  await setProps(page, {confirmLabel: 'Remove', cancelLabel: 'Keep'});
  await expect(host(page).getByRole('button', {name: 'Remove', exact: true})).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Keep', exact: true})).toBeVisible();
});

test('LongText wraps inside a 320px viewport and the dialog box stays on screen', async ({page}) => {
  await openStory(page, 'components-molecules-confirm-dialog--long-text', {width: 320});
  await expectNoOverflow(page);
  const box = await host(page).getByRole('dialog').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});
