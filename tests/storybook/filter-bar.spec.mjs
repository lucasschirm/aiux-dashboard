import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-filter-bar';
const host = (page) => page.locator(HOST);

test('A date range applied in the picker emits change with the range', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default');
  const changes = await captureEvents(page, 'dbp-filter-bar:change');
  // Simulates the packaged picker's apply; the picker itself is covered by its own package.
  await page.evaluate(() => {
    const bar = document.querySelector('#storybook-root').firstElementChild;
    bar.shadowRoot.querySelector('aiux-date-range-picker').dispatchEvent(
      new CustomEvent('date-filter-apply', {
        bubbles: true,
        composed: true,
        detail: {start: '2026-12-01', end: '2026-12-18', dynamicTimeRange: 'custom'}
      })
    );
  });
  expect(await changes()).toEqual([{range: {start: '2026-12-01', end: '2026-12-18', dynamicTimeRange: 'custom'}}]);
});

test('The packaged date range picker renders its trigger with the default label', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--empty');
  await expect(host(page).getByRole('button', {name: 'Date range'})).toBeVisible();
});

test('Choosing a select value emits change with the field id and value', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default');
  const changes = await captureEvents(page, 'dbp-filter-bar:change');
  await host(page).getByRole('combobox', {name: 'State'}).selectOption('faulted');
  expect(await changes()).toEqual([{id: 'state', value: 'faulted'}]);
});

test('The compare toggle is shown only with the compare attribute and emits its state', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--with-compare');
  const changes = await captureEvents(page, 'dbp-filter-bar:change');
  const toggle = host(page).getByRole('switch', {name: 'Compare to previous period'});
  await expect(toggle).toBeChecked();
  await toggle.click();
  // The host has not echoed the new value, so the switch shows its own value again.
  await expect(toggle).toBeChecked();
  expect(await changes()).toEqual([{compare: false}]);
  await setProps(page, {compare: false});
  await expect(toggle).not.toBeChecked();
});

test('The compare switch follows the host after a click, not the click itself', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--with-compare');
  const toggle = host(page).getByRole('switch', {name: 'Compare to previous period'});
  await toggle.click();
  await expect(toggle).toBeChecked();
  await setProps(page, {compare: false});
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await setProps(page, {compare: true});
  await expect(toggle).toBeChecked();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
});

test('The compare toggle is absent by default', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default');
  await expect(host(page).getByRole('switch')).toHaveCount(0);
});

test('Refresh emits refresh', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default');
  const refreshes = await captureEvents(page, 'dbp-filter-bar:refresh');
  await host(page).getByRole('button', {name: 'Refresh'}).click();
  expect(await refreshes()).toHaveLength(1);
});

test('Below 40rem the Filters (n) button emits open-filters', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--mobile', {width: 390});
  const opens = await captureEvents(page, 'dbp-filter-bar:open-filters');
  await host(page).getByRole('button', {name: 'Filters (2)'}).click();
  expect(await opens()).toHaveLength(1);
});

test('A 320px bar with long labels has no horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Space toggles the compare switch and it keeps focus', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--with-compare');
  const changes = await captureEvents(page, 'dbp-filter-bar:change');
  const toggle = host(page).getByRole('switch', {name: 'Compare to previous period'});
  await tabTo(page, toggle);
  await page.keyboard.press('Space');
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeFocused();
  expect(await changes()).toEqual([{compare: false}]);
});

test('The compare switch shows a visible focus ring after keyboard focus', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--with-compare');
  const toggle = host(page).getByRole('switch', {name: 'Compare to previous period'});
  await tabTo(page, toggle);
  const outline = await toggle.evaluate((el) => {
    const style = getComputedStyle(el);
    return {style: style.outlineStyle, width: style.outlineWidth};
  });
  expect(outline.style).toBe('solid');
  expect(outline.width).toBe('2px');
});

test('Enter on the refresh button emits refresh and keeps focus on it', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default');
  const refreshes = await captureEvents(page, 'dbp-filter-bar:refresh');
  const refresh = host(page).getByRole('button', {name: 'Refresh'});
  await refresh.focus();
  await page.keyboard.press('Enter');
  expect(await refreshes()).toHaveLength(1);
  await expect(refresh).toBeFocused();
});

test('Empty has no status text and no refresh button', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--empty');
  await expect(host(page).getByRole('status')).toHaveText('');
  await expect(host(page).getByRole('button', {name: 'Refresh'})).toHaveCount(0);
});

test('A 240px column at 1280px keeps the Filters button at desktop height', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default', {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await host(page).locator('.fb-button').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await host(page).locator('.fb-button').boundingBox()).height).toBeLessThan(44);
});

test('The Filters button is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--mobile', {width: 320});
  expect((await host(page).getByRole('button', {name: 'Filters (2)'}).boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('filters-expanded sets aria-expanded on the Filters button', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--mobile', {width: 390});
  const button = host(page).getByRole('button', {name: 'Filters (2)'});
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await setProps(page, {filtersExpanded: true});
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await setProps(page, {filtersExpanded: false});
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('Inside an inline-flex parent at 1280 the host keeps its width and height', async ({page}) => {
  await openStory(page, 'components-organisms-filter-bar--default', {width: 1280});
  const box = await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const wrap = document.createElement('div');
    wrap.style.display = 'inline-flex';
    host.replaceWith(wrap);
    wrap.appendChild(host);
    const {width, height} = host.getBoundingClientRect();
    return {width, height};
  });
  expect(box.width).toBeGreaterThan(40);
  expect(box.height).toBeLessThan(200);
});
