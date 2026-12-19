import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectFiniteSvg, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-kpi-tile';
const DELTA = 'x-2350307-dashboar-dashboard-boilerplate-delta-indicator';
const tile = (page) => page.locator(HOST);
const LONG_LABEL =
  'Conversations resolved by each agent across every region and every topic in the selected cohort';

test('Plain shows the label, the formatted value and the footer line', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain');
  await expect(tile(page).getByRole('heading', {level: 2, name: 'Conversations'})).toBeVisible();
  await expect(tile(page).locator('.value')).toHaveText('1,822');
  await expect(tile(page).getByText('vs previous 28 days · 39 active users')).toBeVisible();
});

test('Delta renders a delta indicator with the formatted change', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--delta');
  const delta = tile(page).locator(DELTA);
  await expect(delta).toBeVisible();
  await expect(delta).toContainText('8.4%');
});

test('Delta sentiment sets the colour class independently of direction', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--delta');
  const delta = tile(page).locator(DELTA);
  // A falling change that is good news keeps the good (up) colour class.
  await setProps(page, {delta: {value: 0.084, format: 'percent', direction: 'down', sentiment: 'good'}});
  await expect(delta.locator('.lux-delta-up')).toHaveCount(1);
  await expect(delta.locator('.lux-delta-down')).toHaveCount(0);
  // A rising change that is bad news keeps the bad (down) colour class.
  await setProps(page, {delta: {value: 0.084, format: 'percent', direction: 'up', sentiment: 'bad'}});
  await expect(delta.locator('.lux-delta-down')).toHaveCount(1);
  await expect(delta.locator('.lux-delta-up')).toHaveCount(0);
});

test('Sparkline renders the sparkline atom with an accessible name', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--sparkline');
  await expect(tile(page).locator('x-2350307-dashboar-dashboard-boilerplate-sparkline')).toBeVisible();
  await expect(tile(page).getByRole('img', {name: 'Agent runs trend'})).toBeVisible();
});

test('Target renders a progress meter with the value and target', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--target');
  const meter = tile(page).locator('progress');
  await expect(meter).toHaveAttribute('value', '34');
  await expect(meter).toHaveAttribute('max', '100');
  await expect(tile(page).getByText('Target 40%', {exact: true})).toBeVisible();
});

test('Score renders the ring with its caption beside it and no headline value', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--score');
  await expect(tile(page).getByRole('img', {name: '82 out of 100'})).toBeVisible();
  await expect(tile(page).getByText('Weighted from four signals', {exact: true})).toBeVisible();
  // The score-ring has its own inner .value, so check the card's headline row.
  await expect(tile(page).locator('.row')).toHaveCount(0);
});

test('Tracker renders the status tracker with its label', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--tracker');
  await expect(tile(page).getByRole('img', {name: 'Feed availability'})).toBeVisible();
  await expect(tile(page).locator('.segment')).toHaveCount(30);
});

test('Comparison renders both periods as text and as bars', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--comparison');
  await expect(tile(page).getByText('This period', {exact: true})).toBeVisible();
  await expect(tile(page).getByText('Previous', {exact: true})).toBeVisible();
  await expect(tile(page).getByText('$161.50', {exact: true})).toBeVisible();
  await expect(tile(page).locator('progress')).toHaveCount(2);
});

test('Compact uses the smaller value size and Accent draws a 3px top border', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--compact');
  const value = tile(page).locator('.value');
  expect(await value.evaluate((el) => getComputedStyle(el).fontSize)).toBe('24px');
  await openStory(page, 'components-molecules-kpi-tile--accent');
  const card = tile(page).locator('article');
  expect(await card.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('3px');
});

test('WithHelp opens the help popover and Escape returns focus to the trigger', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--with-help');
  const trigger = tile(page).getByRole('button', {name: 'Resolved rate: how this is calculated'});
  await tabTo(page, trigger);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', {name: 'Resolved rate'})).toBeVisible();
  await expect(
    page.getByText('Resolved clicks divided by answered questions. Conversations without an answer are excluded.', {exact: false})
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('The footer link is a real link with its href and emits the link event', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain');
  const link = tile(page).getByRole('link', {name: 'Records'});
  await expect(link).toHaveAttribute('href', '#records');
  const events = await captureEvents(page, 'dbp-kpi-tile:link');
  await link.click();
  expect(await events()).toEqual([{href: '#records'}]);
});

test('The link has a visible focus ring after Tab', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain');
  const link = tile(page).getByRole('link', {name: 'Records'});
  await tabTo(page, link);
  expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('An unsafe link href renders the label without a link', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain');
  await setProps(page, {link: {label: 'Records', href: 'javascript:alert(1)'}});
  await expect(tile(page).locator('a')).toHaveCount(0);
  await expect(tile(page).getByText('Records', {exact: true})).toBeVisible();
});

test('The link hit area is at least 44px tall in a narrow tile and 24px in a wide one', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain', {width: 1280});
  const link = tile(page).getByRole('link', {name: 'Records'});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(24);
  await openStory(page, 'components-molecules-kpi-tile--plain', {width: 320});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('Loading keeps the label, marks the card busy and announces Loading', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--loading');
  await expect(tile(page).locator('article')).toHaveAttribute('aria-busy', 'true');
  await expect(tile(page).getByRole('status')).toHaveText('Loading');
  await expect(tile(page).getByRole('heading', {name: 'Conversations'})).toBeVisible();
});

test('Error shows an em dash and the Unavailable text for screen readers', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--error');
  await expect(tile(page).locator('.value')).toHaveText('—');
  await expect(tile(page).locator('.sr-only', {hasText: 'Unavailable'})).toBeAttached();
  await expect(tile(page).locator('article')).not.toHaveAttribute('aria-busy', 'true');
});

test('A null value renders an em dash and no NaN', async ({page}) => {
  const {errors} = await openStory(page, 'components-molecules-kpi-tile--empty');
  await expect(tile(page).locator('.value')).toHaveText('—');
  await expect(tile(page).getByText('No answered questions in this period', {exact: true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('EdgeValues keeps every SVG geometry attribute finite', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--edge-values');
  await expect(tile(page).locator('.value')).toHaveText('1,250,000');
  await expectFiniteSvg(page);
});

test('LongText stays inside a 320px viewport and keeps the full label in title', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--long-text', {width: 320});
  await expectNoOverflow(page);
  await expect(tile(page).locator('.title')).toHaveAttribute('title', LONG_LABEL);
});

test('Tab order goes from the help trigger to the footer link', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--with-help');
  const trigger = tile(page).getByRole('button', {name: 'Resolved rate: how this is calculated'});
  const link = tile(page).getByRole('link', {name: 'Records'});
  await tabTo(page, trigger);
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
});

test('The footer link uses LinkText in forced colours instead of the primary token', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain');
  const link = tile(page).getByRole('link', {name: 'Records'});
  const normal = await link.evaluate((el) => getComputedStyle(el).color);
  await page.emulateMedia({forcedColors: 'active'});
  const forced = await link.evaluate((el) => getComputedStyle(el).color);
  expect(forced).not.toBe(normal);
});

test('Edge data for every visual keeps SVG finite and shows no undefined or NaN', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--sparkline');
  const cases = [
    {visual: 'sparkline', trend: []},
    {visual: 'sparkline', trend: [5]},
    {visual: 'sparkline', trend: [3, 3, 3]},
    {visual: 'target', target: null},
    {visual: 'target', target: {value: null, max: 0, target: null, label: 'Empty target'}},
    {visual: 'score', score: null},
    {visual: 'tracker', segments: []},
    {visual: 'comparison', comparison: null},
    {visual: 'comparison', comparison: {current: 0, previous: 0, currentLabel: 'Now', previousLabel: 'Before'}}
  ];
  for (const values of cases) {
    await setProps(page, values);
    await expectFiniteSvg(page);
    // Collect text through nested shadow roots, since each child atom has its own.
    const text = await tile(page).evaluate(function collect(host) {
      const walk = (root) => {
        let out = root.textContent ?? '';
        for (const el of root.querySelectorAll('*')) if (el.shadowRoot) out += walk(el.shadowRoot);
        return out;
      };
      return walk(host.shadowRoot);
    });
    expect(text, JSON.stringify(values)).not.toMatch(/undefined|NaN/);
  }
});

test('A 240px tile at 1280px keeps the footer link at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain', {width: 1280});
  await tile(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await tile(page).locator('.link').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await tile(page).locator('.link').boundingBox()).height).toBeLessThan(44);
});

test('An accent tile draws its top border in the tone colour, not black or transparent', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--accent');
  const color = await tile(page).locator('article').evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(color).not.toBe('rgb(0, 0, 0)');
  expect(color).not.toBe('rgba(0, 0, 0, 0)');
});

test('A long label clamps to two lines in a 173px tile at 390 and keeps the full title', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain', {width: 390});
  const label = 'Conversations resolved by each agent across every region and every topic in the selected cohort';
  await setProps(page, {label});
  await tile(page).evaluate((el) => {
    el.style.width = '173px';
  });
  const heading = tile(page).getByRole('heading', {level: 2, name: label});
  const metrics = await heading.evaluate((el) => {
    const style = getComputedStyle(el);
    return {height: el.getBoundingClientRect().height, lineHeight: parseFloat(style.lineHeight), title: el.getAttribute('title')};
  });
  // Two lines: about 2 x line-height. One line would be about half of that, and a third line would exceed it.
  expect(metrics.height).toBeGreaterThanOrEqual(metrics.lineHeight * 2 - 2);
  expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight * 2 + 2);
  expect(metrics.title).toBe(label);
});

test('Inside an inline-flex parent at 1280 the host keeps its width and height', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain', {width: 1280});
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

test('A short label stays on one line at 390 in a 173px tile', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--plain', {width: 390});
  await setProps(page, {label: 'Conversations'});
  await tile(page).evaluate((el) => {
    el.style.width = '173px';
  });
  const heading = tile(page).getByRole('heading', {level: 2, name: 'Conversations'});
  const metrics = await heading.evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight)
  }));
  // One line: about one line-height, so the word is not split mid-word.
  expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight + 2);
  expect(metrics.height).toBeGreaterThanOrEqual(metrics.lineHeight - 2);
});

test('Conversations stays whole on one line beside the help button in a 173px tile at 390', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--with-help', {width: 390});
  await setProps(page, {label: 'Conversations'});
  await tile(page).evaluate((el) => {
    el.style.width = '173px';
  });
  const heading = tile(page).getByRole('heading', {level: 2, name: 'Conversations'});
  const metrics = await heading.evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight)
  }));
  // The word fits whole on one line beside the help button.
  expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight + 2);
});

test('A two-word label wraps between words, not inside one, at 390 beside the help button', async ({page}) => {
  await openStory(page, 'components-molecules-kpi-tile--with-help', {width: 390});
  await setProps(page, {label: 'Technical failure rate'});
  await tile(page).evaluate((el) => {
    el.style.width = '173px';
  });
  const lines = await tile(page).getByRole('heading', {level: 2}).evaluate((el) => {
    // Collect the words that start each rendered line.
    const range = document.createRange();
    const text = el.firstChild?.nodeType === 3 ? el.firstChild : [...el.childNodes].find((n) => n.nodeType === 3);
    const words = text.textContent.trim().split(/\s+/);
    let offset = text.textContent.indexOf(words[0]);
    const tops = [];
    for (const word of words) {
      const start = text.textContent.indexOf(word, offset);
      range.setStart(text, start);
      range.setEnd(text, start + word.length);
      const rects = [...range.getClientRects()];
      tops.push(rects.length);
      offset = start + word.length;
    }
    return tops;
  });
  // Each word renders in a single box: none is split across two lines.
  expect(lines.every((count) => count === 1)).toBe(true);
});
