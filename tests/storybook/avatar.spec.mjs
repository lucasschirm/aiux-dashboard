import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, setProps} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-avatar';
const avatar = (page) => page.locator(HOST);

test('Two words give two initials', async ({page}) => {
  await openStory(page, 'components-atoms-avatar--default');
  await expect(avatar(page).locator('.avatar')).toHaveText('OU');
  await expect(avatar(page).locator('.avatar')).toHaveAttribute('aria-hidden', 'true');
});

test('A single word gives one initial', async ({page}) => {
  await openStory(page, 'components-atoms-avatar--default');
  await setProps(page, {name: 'Ada'});
  await expect(avatar(page).locator('.avatar')).toHaveText('A');
});

test('An empty name renders no text and no errors', async ({page}) => {
  const {errors} = await openStory(page, 'components-atoms-avatar--default');
  await setProps(page, {name: ''});
  await expect(avatar(page).locator('.avatar')).toHaveText('');
  await setProps(page, {name: null});
  await expect(avatar(page).locator('.avatar')).toHaveText('');
  expect(errors).toEqual([]);
});

test('A labelled avatar is announced as an image with its label', async ({page}) => {
  await openStory(page, 'components-atoms-avatar--default');
  await setProps(page, {label: 'Assigned to OneCX User018'});
  await expect(page.getByRole('img', {name: 'Assigned to OneCX User018'})).toBeVisible();
  await expect(avatar(page).locator('.avatar')).not.toHaveAttribute('aria-hidden', 'true');
});

test('The size token sets the pixel size', async ({page}) => {
  await openStory(page, 'components-atoms-avatar--large');
  await expect(avatar(page).locator('.avatar')).toHaveCSS('width', '40px');
  await setProps(page, {size: 'sm'});
  await expect(avatar(page).locator('.avatar')).toHaveCSS('width', '26px');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-atoms-avatar--long-text', {width: 320});
  await expectNoOverflow(page);
});
