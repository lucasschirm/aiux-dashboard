import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-cascade-select';
const host = (page) => page.locator(HOST);
const jtbd = (page) => host(page).getByLabel('JTBD');
const category = (page) => host(page).getByLabel('Intent category');
const subcategory = (page) => host(page).getByLabel('Intent sub-category');
const HINT = 'Each level is disabled until its parent is chosen; changing a parent clears its children.';

test('Only the first level is enabled until its parent is chosen', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--default');
  await expect(jtbd(page)).toBeEnabled();
  await expect(category(page)).toBeDisabled();
  await expect(subcategory(page)).toBeDisabled();
});

test('Choosing each level fills the next and emits the padded path', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--default');
  const changes = await captureEvents(page, 'dbp-cascade-select:change');
  await jtbd(page).selectOption('learn');
  await expect(category(page)).toBeEnabled();
  await category(page).selectOption('Training');
  await expect(subcategory(page)).toBeEnabled();
  await subcategory(page).selectOption('Course progress');
  expect(await changes()).toEqual([
    {value: ['learn', '', '']},
    {value: ['learn', 'Training', '']},
    {value: ['learn', 'Training', 'Course progress']}
  ]);
});

test('Changing a parent clears the levels below it and emits the padded path', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--complete');
  const changes = await captureEvents(page, 'dbp-cascade-select:change');
  await expect(subcategory(page)).toHaveValue('Course progress');
  await jtbd(page).selectOption('support');
  await expect(category(page)).toHaveValue('');
  await expect(subcategory(page)).toHaveValue('');
  await expect(subcategory(page)).toBeDisabled();
  expect(await changes()).toEqual([{value: ['support', '', '']}]);
});

test('The Partial story shows the chosen levels and enables the level after them', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--partial');
  await expect(jtbd(page)).toHaveValue('learn');
  await expect(category(page)).toHaveValue('Training');
  await expect(subcategory(page)).toBeEnabled();
});

test('The hint is the accessible description of the last level', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--default');
  await expect(subcategory(page)).toHaveAccessibleDescription(HINT);
  await expect(jtbd(page)).not.toHaveAccessibleDescription(HINT);
});

test('Empty tree shows every level with its placeholder and nothing to choose', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--empty');
  await expect(jtbd(page)).toBeEnabled();
  await expect(jtbd(page)).toHaveValue('');
  await expect(category(page)).toBeDisabled();
  await expect(subcategory(page)).toBeDisabled();
  await expect(host(page).getByText('JTBD', {exact: true})).toBeVisible();
});

test('Long text stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-cascade-select--long-text', {width: 320});
  await expect(host(page).getByText('Job to be done for the learner', {exact: false})).toBeVisible();
  await expectNoOverflow(page, '.cs');
});
