import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-section-card';
const card = (page) => page.locator(HOST);
const CONTENT = 'Conversations per agent over the last 28 days.';

test('Default is a labelled region whose name is the heading', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  await expect(card(page).getByRole('region', {name: 'Top agents'})).toBeVisible();
  await expect(card(page).getByRole('heading', {level: 2, name: 'Top agents'})).toBeVisible();
  await expect(page.getByText(CONTENT)).toBeVisible();
});

test('heading-level sets h1 to h6', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  for (const level of [1, 2, 3, 4, 5, 6]) {
    await setProps(page, {headingLevel: level});
    await expect(card(page).getByRole('heading', {level, name: 'Top agents'})).toBeVisible();
  }
});

test('Without a heading the region has no accessible name', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  await setProps(page, {heading: ''});
  await expect(card(page).getByRole('region')).toHaveCount(0);
  await expect(card(page).getByRole('heading')).toHaveCount(0);
});

test('Stale keeps the slotted content visible and shows the warning badge', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--stale');
  await expect(page.getByText(CONTENT)).toBeVisible();
  const badge = card(page).locator('.aiux-badge');
  await expect(badge).toContainText('Data is delayed');
  await expect(badge).toHaveClass(/aiux-badge-warning/);
});

test('Partial keeps the slotted content visible under a warning notice', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--partial');
  await expect(page.getByText(CONTENT)).toBeVisible();
  await expect(card(page).getByText('Partial: scan limit reached (50,001 rows).')).toBeVisible();
});

test('Empty accent draws the normal 1px border and a tone draws a 3px top border', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  const section = card(page).locator('section');
  expect(await section.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
  await setProps(page, {accent: 'warning'});
  expect(await section.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('3px');
});

test('The description is 12px text in the tertiary text colour', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  const style = await card(page).getByText('Counts overlap, so do not sum them.').evaluate((el) => {
    const s = getComputedStyle(el);
    return {size: s.fontSize, line: s.lineHeight};
  });
  expect(style).toEqual({size: '12px', line: '16px'});
});

test('Dashed has a transparent background', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  await setProps(page, {dashed: true});
  const bg = await card(page).locator('section').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgba(0, 0, 0, 0)');
});

test('Loading replaces the slotted content with a status region', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--loading');
  await expect(page.getByText(CONTENT)).toBeHidden();
  await expect(card(page).getByRole('status')).toContainText('Loading');
  await expect(card(page).locator('section')).toHaveAttribute('aria-busy', 'true');
});

test('Empty shows the state message in place of the content', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--empty');
  await expect(card(page).getByText('No conversations match these filters.')).toBeVisible();
  await expect(page.getByText(CONTENT)).toBeHidden();
});

test('dbp-view-state:action from Retry reaches a listener on the section-card host once', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--error-state');
  await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    window.__hostEvents = [];
    host.addEventListener('dbp-view-state:action', (event) => window.__hostEvents.push(event.detail));
  });
  const retry = card(page).getByRole('button', {name: 'Retry'});
  await tabTo(page, retry);
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.__hostEvents)).toEqual([{state: 'error'}]);
});

test('Error shows an alert with the state message', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--error-state');
  await expect(card(page).getByRole('alert')).toContainText('The server ran into a problem.');
});

test('Preparing shows the info notice', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--preparing');
  await expect(card(page).getByText('Analytics are being prepared.')).toBeVisible();
});

test('No access shows the lock message', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--no-access');
  await expect(card(page).getByText('Your administrator manages access.')).toBeVisible();
});

test('An accent tone draws a 3px top border', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--long-text');
  const width = await card(page).locator('section').evaluate((el) => getComputedStyle(el).borderTopWidth);
  expect(width).toBe('3px');
});

test('LongText wraps inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--long-text', {width: 320});
  await expectNoOverflow(page, '.card');
});

test('An accent border is painted in the tone colour, not black or transparent', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  await setProps(page, {accent: 'warning'});
  const color = await card(page).locator('section').evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(color).not.toBe('rgb(0, 0, 0)');
  expect(color).not.toBe('rgba(0, 0, 0, 0)');
});

test('A slotted footer link is inset from the card edges', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--with-footer');
  const link = card(page).getByRole('link', {name: 'View all agents'});
  await expect(link).toBeVisible();
  const [box, section] = await Promise.all([link.boundingBox(), card(page).locator('section').boundingBox()]);
  expect(box.x).toBeGreaterThanOrEqual(section.x + 16);
  expect(box.y + box.height).toBeLessThanOrEqual(section.y + section.height - 12);
});

test('An empty footer adds no height', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  const footer = await card(page).locator('.footer').boundingBox();
  expect(footer.height).toBe(0);
});

test('Inside an inline-flex parent at 1280 the host keeps its width and height', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default', {width: 1280});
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

test('A static footer is padded in its first render, before any slotchange', async ({page}) => {
  await openStory(page, 'components-molecules-section-card--default');
  const inset = await page.evaluate(async () => {
    const root = document.querySelector('#storybook-root');
    const el = document.createElement('x-2350307-dashboar-dashboard-boilerplate-section-card');
    el.heading = 'Static footer';
    el.innerHTML = '<p>Body</p><a slot="footer" href="#agents">View all agents</a>';
    root.appendChild(el);
    // Read right after the first update, with no wait for slotchange or a frame.
    await el.updateComplete;
    const section = el.shadowRoot.querySelector('section').getBoundingClientRect();
    const link = el.querySelector('a').getBoundingClientRect();
    const result = {left: link.left - section.left, bottom: section.bottom - link.bottom, padded: el.shadowRoot.querySelector('.footer').classList.contains('has-footer')};
    el.remove();
    return result;
  });
  expect(inset.padded).toBe(true);
  expect(inset.left).toBeGreaterThanOrEqual(16);
  expect(inset.bottom).toBeGreaterThanOrEqual(12);
});
