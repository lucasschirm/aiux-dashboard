import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-quick-filters';
const host = (page) => page.locator(HOST);
const radio = (page, name) => host(page).getByRole('radio', {name});

// The focus ring must be drawn: outline-style is set and the width is not zero.
async function expectFocusRing(locator) {
  const outline = await locator.evaluate((el) => {
    const style = getComputedStyle(el);
    return {outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth};
  });
  expect(outline.outlineStyle).not.toBe('none');
  expect(outline.outlineWidth).not.toBe('0px');
}

test('Single-select chips form a labelled radio group with one checked', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  await expect(host(page).getByRole('radiogroup', {name: 'Show'})).toBeVisible();
  await expect(radio(page, /^All/)).toHaveAttribute('aria-checked', 'true');
  await expect(radio(page, /^Mine/)).toHaveAttribute('aria-checked', 'false');
});

test('Arrow keys move the selection and focus, and emit change', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  const changes = await captureEvents(page, 'dbp-quick-filters:change');
  await radio(page, /^All/).focus();
  await page.keyboard.press('ArrowRight');
  await expect(radio(page, /^Mine/)).toBeFocused();
  await expect(radio(page, /^Mine/)).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('End');
  await expect(radio(page, /^Faulted/)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(radio(page, /^All/)).toBeFocused();
  expect(await changes()).toEqual([{value: 'mine'}, {value: 'faulted'}, {value: 'all'}]);
});

test('Home and ArrowLeft move to the first and previous chips', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--with-counts');
  await radio(page, /^Faulted/).focus();
  await page.keyboard.press('Home');
  await expect(radio(page, /^All/)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(radio(page, /^Faulted/)).toBeFocused();
});

test('Space selects the focused chip', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  const changes = await captureEvents(page, 'dbp-quick-filters:change');
  await radio(page, /^Handoff/).focus();
  await page.keyboard.press('Space');
  await expect(radio(page, /^Handoff/)).toHaveAttribute('aria-checked', 'true');
  expect(await changes()).toEqual([{value: 'handoff'}]);
});

test('Only the checked chip is in the tab order', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  await expect(radio(page, /^All/)).not.toHaveAttribute('tabindex');
  await expect(radio(page, /^Mine/)).toHaveAttribute('tabindex', '-1');
  await expect(radio(page, /^Handoff/)).toHaveAttribute('tabindex', '-1');
  await expect(radio(page, /^Faulted/)).toHaveAttribute('tabindex', '-1');
  await tabTo(page, radio(page, /^All/));
});

test('A focused chip shows a visible focus ring that the scroll row does not clip', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  await tabTo(page, radio(page, /^All/));
  await expectFocusRing(radio(page, /^All/));
  const inset = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const row = host.shadowRoot.querySelector('.row');
    const pill = host.shadowRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-toggle-pill');
    return pill.getBoundingClientRect().top - row.getBoundingClientRect().top;
  });
  // The row pads each chip by 4px, which fits the 2px ring plus its 2px offset.
  expect(inset).toBeGreaterThanOrEqual(4);
});

test('Pressed and unpressed chips differ in forced colours', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  await page.emulateMedia({forcedColors: 'active'});
  const background = (name) => radio(page, name).evaluate((el) => getComputedStyle(el).backgroundColor);
  const pressed = await background(/^All/);
  const unpressed = await background(/^Mine/);
  expect(pressed).not.toBe(unpressed);
  // The selected chip opts out of forced colours; the unpressed chip must not.
  const adjust = await radio(page, /^Mine/).evaluate((el) => getComputedStyle(el).forcedColorAdjust);
  expect(adjust).not.toBe('none');
});

test('Multiple mode toggles chips independently with aria-pressed', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--multiple');
  const changes = await captureEvents(page, 'dbp-quick-filters:change');
  const billing = host(page).getByRole('button', {name: /^Billing/});
  await expect(billing).toHaveAttribute('aria-pressed', 'true');
  await host(page).getByRole('button', {name: /^Marketing/}).click();
  expect(await changes()).toEqual([{value: ['billing', 'marketing']}]);
  await billing.click();
  expect(await changes()).toEqual([{value: ['billing', 'marketing']}, {value: ['marketing']}]);
  await expect(billing).toHaveAttribute('aria-pressed', 'false');
});

test('Counts are shown and the status reports rows shown', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--with-counts');
  await expect(host(page).getByRole('status')).toHaveText('44 of 1,240 shown');
});

test('Setting the value updates the checked chip', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--default');
  await setProps(page, {value: 'handoff'});
  await expect(radio(page, /^Handoff/)).toHaveAttribute('aria-checked', 'true');
});

test('Empty renders its label and no chips', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--empty');
  await expect(host(page).getByText('Show', {exact: true})).toBeVisible();
  await expect(host(page).getByRole('radio')).toHaveCount(0);
});

test('A 320px row scrolls sideways inside itself and the page does not scroll', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Eight counted options at 390 do not overflow the page', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--with-counts', {width: 390});
  await setProps(page, {
    options: Array.from({length: 8}, (_, index) => ({value: `option-${index}`, label: `Option ${index}`, count: 100 + index})),
    value: 'option-0',
    shownText: '8',
    total: 8
  });
  await expectNoOverflow(page);
});

const CHIP = 'x-2350307-dashboar-dashboard-boilerplate-toggle-pill';

// Runs in the page: whether the chip for `value` lies fully inside the scrolling row, with the row's scroll and direction.
function chipBox(value) {
  const host = document.querySelector('#storybook-root').firstElementChild;
  const row = host.shadowRoot.querySelector('.row');
  const pill = host.shadowRoot.querySelector(`x-2350307-dashboar-dashboard-boilerplate-toggle-pill[value="${value}"]`);
  const r = row.getBoundingClientRect();
  const p = pill.getBoundingClientRect();
  return {inside: p.left >= r.left && p.right <= r.right, scrollLeft: row.scrollLeft, direction: getComputedStyle(row).direction};
}

// Two frames: the reveal runs in the frame after the render.
const settle = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

test('A checked chip beyond the visible area is revealed inside the row when the value changes at 390', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--with-counts', {width: 390});
  const [first, last] = await host(page).evaluate((el) => [el.options[0].value, el.options.at(-1).value]);
  // Start with the first chip checked, so the last one is off-screen before the change.
  await setProps(page, {value: first});
  await page.evaluate(settle);
  expect((await page.evaluate(chipBox, last)).inside).toBe(false);
  await setProps(page, {value: last});
  await page.evaluate(settle);
  const box = await page.evaluate(chipBox, last);
  expect(box.inside).toBe(true);
  expect(box.scrollLeft).toBeGreaterThan(0);
  await expect(host(page).locator(`${CHIP}[value="${last}"]`).getByRole('radio')).toHaveAttribute('aria-checked', 'true');
});

test('On first render a checked chip beyond the visible area is revealed inside the row at 390', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--with-counts', {width: 390});
  const [first, last] = await host(page).evaluate((el) => [el.options[0].value, el.options.at(-1).value]);
  const result = await page.evaluate(
    async ([firstValue, lastValue]) => {
      const old = document.querySelector('#storybook-root').firstElementChild;
      const make = (value) => {
        const el = document.createElement('x-2350307-dashboar-dashboard-boilerplate-quick-filters');
        el.options = old.options;
        el.label = 'Show';
        el.value = value;
        return el;
      };
      // Control: with the first chip checked the last chip starts off-screen at this width.
      const control = make(firstValue);
      old.replaceWith(control);
      await control.updateComplete;
      const offScreen = (el, value) => {
        const row = el.shadowRoot.querySelector('.row');
        const pill = el.shadowRoot.querySelector(`x-2350307-dashboar-dashboard-boilerplate-toggle-pill[value="${value}"]`);
        const r = row.getBoundingClientRect();
        const p = pill.getBoundingClientRect();
        return p.left < r.left || p.right > r.right;
      };
      const startsOffScreen = offScreen(control, lastValue);
      // The first render with the last chip checked: no setProps, so the reveal runs on the first update.
      const el = make(lastValue);
      control.replaceWith(el);
      await el.updateComplete;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const row = el.shadowRoot.querySelector('.row');
      return {startsOffScreen, inside: !offScreen(el, lastValue), scrollLeft: row.scrollLeft};
    },
    [first, last]
  );
  expect(result.startsOffScreen).toBe(true);
  expect(result.inside).toBe(true);
  expect(result.scrollLeft).toBeGreaterThan(0);
});

test('In RTL the revealed chip is inside the row and the row scrolls toward the start', async ({page}) => {
  await openStory(page, 'components-organisms-quick-filters--with-counts', {width: 390});
  const [first, last] = await host(page).evaluate((el) => [el.options[0].value, el.options.at(-1).value]);
  await host(page).evaluate((el) => el.setAttribute('dir', 'rtl'));
  await setProps(page, {value: first});
  await page.evaluate(settle);
  expect((await page.evaluate(chipBox, last)).inside).toBe(false);
  await setProps(page, {value: last});
  await page.evaluate(settle);
  const box = await page.evaluate(chipBox, last);
  expect(box.direction).toBe('rtl');
  expect(box.inside).toBe(true);
  expect(box.scrollLeft).toBeLessThan(0);
});
