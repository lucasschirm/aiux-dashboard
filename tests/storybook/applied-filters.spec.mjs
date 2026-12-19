import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-applied-filters';
const host = (page) => page.locator(HOST);
const remove = (page, label) => host(page).getByRole('button', {name: `Remove filter ${label}`});

const APPLIED_THREE = [
  {id: 'state', label: 'State: Faulted'},
  {id: 'agent', label: 'Agent: CX'},
  {id: 'timeframe', label: 'Last 14 days'}
];

test('Removing a pill emits remove with its id', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  const removed = await captureEvents(page, 'dbp-applied-filters:remove');
  await remove(page, 'State: Faulted').click();
  expect(await removed()).toEqual([{id: 'state'}]);
});

test('After removing the first pill focus moves to the next pill', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await remove(page, 'State: Faulted').focus();
  await page.keyboard.press('Enter');
  await setProps(page, {filters: APPLIED_THREE.slice(1)});
  await expect(remove(page, 'Agent: CX')).toBeFocused();
});

test('After removing the last pill focus moves to the previous pill', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await remove(page, 'Last 14 days').focus();
  await page.keyboard.press('Enter');
  await setProps(page, {filters: APPLIED_THREE.slice(0, 2)});
  await expect(remove(page, 'Agent: CX')).toBeFocused();
});

test('Clear all emits clear', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  const cleared = await captureEvents(page, 'dbp-applied-filters:clear');
  await host(page).getByRole('button', {name: 'Clear all'}).click();
  expect(await cleared()).toHaveLength(1);
});

test('A locked filter shows a lock and no remove button', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--with-locked');
  await expect(host(page).getByText('Tenant: Dashboard boilerplate')).toBeVisible();
  await expect(remove(page, 'Tenant: Dashboard boilerplate')).toHaveCount(0);
  await expect(host(page).getByText('Locked filter', {exact: true})).toHaveCount(1);
});

test('The group is named with the count of applied filters', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await expect(host(page).getByRole('group', {name: 'Applied filters, 3 applied'})).toBeVisible();
});

test('Empty shows the empty text and no Clear all', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--empty');
  await expect(host(page).getByText('No filters applied')).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Clear all'})).toHaveCount(0);
});

test('A long label truncates inside a 320px container without overflow', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(host(page).getByTitle('Requester: Newly onboarded user unable to log in to the support portal from a mobile browser').first()).toBeVisible();
});

const group = (page) => host(page).getByRole('group', {name: /Applied filters/});

test('A focused remove button shows a visible focus ring', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await tabTo(page, remove(page, 'State: Faulted'));
  const outline = await remove(page, 'State: Faulted').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
});

test('Removing the only remaining removable pill moves focus to the group, not the page', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await setProps(page, {filters: [APPLIED_THREE[0]]});
  await remove(page, 'State: Faulted').click();
  await setProps(page, {filters: []});
  await expect(group(page)).toBeFocused();
});

test('When no removable pill is left, focus falls back to Clear all', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await setProps(page, {filters: [{id: 'tenant', label: 'Tenant: Dashboard boilerplate', locked: true}, APPLIED_THREE[0]]});
  await remove(page, 'State: Faulted').click();
  await setProps(page, {filters: [{id: 'tenant', label: 'Tenant: Dashboard boilerplate', locked: true}]});
  await expect(host(page).getByRole('button', {name: 'Clear all'})).toBeFocused();
});

test('Clear all empties the list and focus lands on the group', async ({page}) => {
  await openStory(page, 'components-organisms-applied-filters--default');
  await host(page).getByRole('button', {name: 'Clear all'}).click();
  await setProps(page, {filters: []});
  await expect(group(page)).toBeFocused();
  await expect(host(page).getByRole('button', {name: 'Clear all'})).toHaveCount(0);
});
