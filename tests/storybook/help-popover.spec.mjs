import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-help-popover';
const host = (page) => page.locator(HOST);
const trigger = (page) => host(page).getByRole('button', {name: 'How is resolved rate calculated?'});
const panel = (page) => page.getByRole('dialog', {name: 'Resolved rate'});

test('Default trigger is a named help button and the panel starts closed', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await expect(trigger(page)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
});

test('The trigger has aria-haspopup and a visible focus ring when focused', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await expect(trigger(page)).toHaveAttribute('aria-haspopup', 'dialog');
  await tabTo(page, trigger(page));
  expect(await trigger(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('aria-expanded on the real trigger goes false, true, false', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
});

test('Enter opens the popover, Escape closes it and returns focus to the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  const opened = await captureEvents(page, 'dbp-help-popover:open');
  const closed = await captureEvents(page, 'dbp-help-popover:close');

  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  // The body is slotted into the popover panel, so it is searched page-wide.
  await expect(page.getByText('Resolved clicks divided by answered questions.', {exact: false})).toBeVisible();
  expect(await opened()).toHaveLength(1);

  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
  expect(await closed()).toHaveLength(1);
});

test('Space opens the popover from the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Space');
  await expect(panel(page)).toBeVisible();
});

test('A click outside the open popover closes it', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await trigger(page).click();
  await expect(panel(page)).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(panel(page)).toHaveCount(0);
});

test('The optional link is focusable with a visible focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  const link = page.getByRole('link', {name: 'Open the glossary'});
  await expect(link).toHaveAttribute('href', '#glossary');
  await link.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('A javascript: href from data renders no link and no href attribute', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await setProps(page, {href: 'javascript:alert(1)'});
  await trigger(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(page.getByText('Resolved clicks divided by answered questions.', {exact: false})).toBeVisible();
  await expect(page.getByRole('link', {name: 'Open the glossary'})).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelectorAll('a[href^="javascript"]').length)).toBe(0);
});

test('The Open story renders the popover opened', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--open');
  await expect(panel(page)).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Help', exact: true})).toHaveAttribute('aria-expanded', 'true');
  await expect(host(page).getByText('Help', {exact: true})).toBeVisible();
});

test('An opened popover has no axe violations in dark mode', async ({page}) => {
  await page.goto('/iframe.html?id=components-molecules-help-popover--default&viewMode=story&globals=theme:dark');
  await page.waitForSelector('body.sb-show-main');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  const results = await new AxeBuilder({page})
    .include('#storybook-root')
    .include('aiux-teleport')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('An empty triggerLabel falls back to the Help name', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await setProps(page, {triggerLabel: ''});
  await expect(host(page).getByRole('button', {name: 'Help', exact: true})).toBeVisible();
});

test('Empty body and heading render no placeholder text', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-help-popover--default');
  await setProps(page, {heading: '', body: '', linkLabel: '', href: ''});
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', {name: 'How is resolved rate calculated?'})).toBeVisible();
  const text = await page.evaluate(() => document.body.innerText);
  expect(text).not.toMatch(/undefined|NaN|null/);
  expect(errors).toEqual([]);
});

test('The xs panel content is 240px wide and the sm panel is 320px wide', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await trigger(page).click();
  await expect(panel(page)).toBeVisible();
  const xs = await page.locator('.hp-content').first().boundingBox();
  expect(xs.width).toBeCloseTo(240, 0);
  await page.keyboard.press('Escape');

  await openStory(page, 'components-molecules-help-popover--small');
  await host(page).getByRole('button', {name: 'How is median response time calculated?'}).click();
  await expect(page.getByRole('dialog', {name: 'Median response time'})).toBeVisible();
  const sm = await page.locator('.hp-content').first().boundingBox();
  expect(sm.width).toBeCloseTo(320, 0);
  expect(sm.width).toBeGreaterThan(xs.width);
});

test('LongText stays inside a 320px viewport with the popover open', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--long-text', {width: 320});
  await host(page).getByRole('button', {name: /weighted engagement score/}).click();
  const box = await page.getByRole('dialog', {name: /weighted engagement score/}).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await expectNoOverflow(page, '.aiux-btn');
});

test('The trigger hit area is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default', {width: 320});
  const box = await trigger(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Escape closes the popover and syncs open to false; setting open true reopens it', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--default');
  await tabTo(page, trigger(page));
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(host(page)).toHaveJSProperty('open', false);
  await setProps(page, {open: true});
  await expect(panel(page)).toBeVisible();
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
});

const labelTrigger = (page) => host(page).getByRole('button', {name: 'Help', exact: true});

test('The labelled trigger has its label as accessible name and visible text', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--with-label');
  await expect(labelTrigger(page)).toBeVisible();
  await expect(labelTrigger(page)).toHaveText('Help');
});

test('The labelled trigger has aria-haspopup and aria-expanded that follow the popover', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--with-label');
  await expect(labelTrigger(page)).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(labelTrigger(page)).toHaveAttribute('aria-expanded', 'false');
  await tabTo(page, labelTrigger(page));
  await page.keyboard.press('Enter');
  await expect(labelTrigger(page)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(labelTrigger(page)).toHaveAttribute('aria-expanded', 'false');
});

test('The labelled trigger shows a focus ring', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--with-label');
  await tabTo(page, labelTrigger(page));
  expect(await labelTrigger(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The labelled trigger is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--with-label', {width: 320});
  const box = await labelTrigger(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('A long label truncates inside a 320px viewport with its full text in title', async ({page}) => {
  await openStory(page, 'components-molecules-help-popover--with-label', {width: 320});
  const long = 'How the weighted engagement score for every tracked source is calculated across all regions';
  await setProps(page, {triggerLabel: long});
  await expect(host(page).locator('.hp-trigger span')).toHaveAttribute('title', long);
  const box = await host(page).locator('.hp-trigger').boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await expectNoOverflow(page, '.hp-trigger');
});

test('The labelled trigger keeps a visible border in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-help-popover--with-label');
  const border = await labelTrigger(page).evaluate((el) => {
    const style = getComputedStyle(el);
    return {width: style.borderTopWidth, style: style.borderTopStyle};
  });
  expect(border).toEqual({width: '1px', style: 'solid'});
});
