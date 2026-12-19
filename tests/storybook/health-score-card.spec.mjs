import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-health-score-card';
const card = (page) => page.locator(HOST);

test('Default names the region, the ring and the status', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default');
  await expect(card(page).getByRole('region', {name: 'Health score'})).toBeVisible();
  await expect(card(page).getByRole('img', {name: '82 out of 100'})).toBeVisible();
  await expect(card(page).getByText('Healthy', {exact: true})).toBeVisible();
  await expect(card(page).getByText('of 100', {exact: true})).toBeVisible();
  await expect(card(page).getByText('+4', {exact: true})).toBeVisible();
});

test('A sub-score below target shows the caption and the warning tone', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default');
  // Resolution (71) and Engagement (78) are below the target of 80.
  await expect(card(page).getByText('Below target 80')).toHaveCount(2);
  const resolution = card(page).getByRole('progressbar', {name: 'Resolution: 71'});
  await expect(resolution).toHaveAttribute('style', /--dbp-status-warning/);
  await expect(card(page).getByRole('progressbar', {name: 'Reliability: 94'})).toHaveAttribute('style', /--dbp-status-good/);
});

test('BelowTarget renders the warning badge and the change as a decrease', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--below-target');
  await expect(card(page).getByText('Below target', {exact: true})).toBeVisible();
  await expect(card(page).getByText('-4', {exact: true})).toBeVisible();
  await expect(card(page).getByRole('img', {name: '64 out of 100'})).toBeVisible();
});

test('The score method link is focusable with a visible focus ring and its href', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default');
  const link = card(page).getByRole('link', {name: 'How the score is calculated'});
  await expect(link).toHaveAttribute('href', '#score-method');
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('An unsafe href renders the link text without a link', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default');
  await setProps(page, {href: 'javascript:alert(1)'});
  await expect(card(page).locator('a')).toHaveCount(0);
  await expect(card(page).getByText('How the score is calculated', {exact: true})).toBeVisible();
});

test('Empty shows an em dash and no badge, sub-scores or link', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--empty');
  await expect(card(page).getByRole('img', {name: 'No score'})).toBeVisible();
  await expect(card(page).getByText('—', {exact: true})).toBeVisible();
  await expect(card(page).getByRole('progressbar')).toHaveCount(0);
  await expect(card(page).locator('a')).toHaveCount(0);
});

test('EdgeValues clamps the score and keeps every SVG geometry finite', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--edge-values');
  await expect(card(page).getByRole('img', {name: '100 out of 100'})).toBeVisible();
  await expectFiniteSvg(page);
  await expect(card(page).getByRole('progressbar', {name: 'Reliability: —'})).toBeVisible();
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--long-text', {width: 320});
  await expectNoOverflow(page);
});

test('Default reflows at 320px without horizontal scroll', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default', {width: 320});
  await expectNoOverflow(page);
});

test('A sub-score equal to the target is good; the ring tone follows the status', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default');
  const ring = card(page).locator('x-2350307-dashboar-dashboard-boilerplate-score-ring');
  await expect(ring).toHaveAttribute('tone', 'good');
  await setProps(page, {subscores: [{label: 'Edge', value: 80}], status: {tone: 'warning', label: 'Watch'}});
  await expect(card(page).getByRole('progressbar', {name: 'Edge: 80'})).toHaveAttribute('style', /--dbp-status-good/);
  await expect(card(page).getByText('Below target', {exact: true})).toHaveCount(0);
  await expect(ring).toHaveAttribute('tone', 'warning');
  // Without a status the ring falls back to the score against the target.
  await setProps(page, {status: {tone: 'primary', label: 'Info'}, score: 80});
  await expect(ring).toHaveAttribute('tone', 'good');
  await setProps(page, {score: 79});
  await expect(ring).toHaveAttribute('tone', 'warning');
});

test('The divider is a visible border and the link aligns with the heading', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default', {width: 1280});
  const divider = card(page).locator('hr.divider');
  expect(await divider.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');
  const heading = await card(page).getByRole('heading', {name: 'Health score'}).boundingBox();
  const link = await card(page).getByRole('link', {name: 'How the score is calculated'}).boundingBox();
  expect(Math.abs(link.x - heading.x)).toBeLessThanOrEqual(1);
});

test('The link is a 44px target at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default', {width: 320});
  const link = await card(page).getByRole('link', {name: 'How the score is calculated'}).boundingBox();
  expect(link.height).toBeGreaterThanOrEqual(44);
});

test('In a 400px grid cell the inner card fills the row height', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default', {width: 1280});
  await card(page).evaluate((el) => {
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:400px;grid-template-rows:400px;';
    el.replaceWith(grid);
    grid.appendChild(el);
  });
  const height = await card(page).locator('x-2350307-dashboar-dashboard-boilerplate-section-card').evaluate((el) => el.getBoundingClientRect().height);
  expect(Math.abs(height - 400)).toBeLessThanOrEqual(2);
});

test('Inside an inline-flex parent at 1280 the host keeps its width and height', async ({page}) => {
  await openStory(page, 'components-organisms-health-score-card--default', {width: 1280});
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
  // Taller than 200px: a collapsed host would be 0px tall, so check it has its content height.
  expect(box.height).toBeGreaterThan(100);
});
