import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-refine-panel';
const host = (page) => page.locator(HOST);
const DEFAULT = 'components-organisms-refine-panel--default';
const APPLY = 'dbp-refine-panel:apply';
const DRAFT = 'dbp-refine-panel:draft-change';
const RESET = 'dbp-refine-panel:reset';

const agentCx = (page) => host(page).getByRole('checkbox', {name: /MyNow Hub CX Agent/});

test('Checkbox rows show counts and the applied option is checked', async ({page}) => {
  await openStory(page, DEFAULT);
  await expect(agentCx(page)).toBeChecked();
  await expect(host(page).getByText('702', {exact: true})).toBeVisible();
  const drafts = await captureEvents(page, DRAFT);
  await host(page).getByRole('checkbox', {name: /Knowledge Finder/}).check();
  expect((await drafts()).at(-1).values.agent).toEqual(['cx', 'kf']);
});

test('Pills toggle and emit their draft values', async ({page}) => {
  await openStory(page, DEFAULT);
  const open = host(page).getByRole('button', {name: /^Open/});
  await expect(open).toHaveAttribute('aria-pressed', 'true');
  const drafts = await captureEvents(page, DRAFT);
  await open.click();
  await expect(open).toHaveAttribute('aria-pressed', 'false');
  await host(page).getByRole('button', {name: /^Completed/}).click();
  expect((await drafts()).at(-1).values.state).toEqual(['faulted', 'completed']);
});

test('Segmented timeframe presses exactly one option and emits its value', async ({page}) => {
  await openStory(page, DEFAULT);
  const drafts = await captureEvents(page, DRAFT);
  await host(page).getByRole('button', {name: '28d'}).click();
  await expect(host(page).getByRole('button', {name: '28d'})).toHaveAttribute('aria-pressed', 'true');
  await expect(host(page).getByRole('button', {name: '14d'})).toHaveAttribute('aria-pressed', 'false');
  expect((await drafts()).at(-1).values.timeframe).toBe('28');
});

test('Show results emits apply with the whole draft', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('checkbox', {name: /Knowledge Finder/}).check();
  await host(page).getByRole('button', {name: 'Show 42 results'}).click();
  expect(await applied()).toEqual([
    {values: {state: ['open', 'faulted'], timeframe: '14', agent: ['cx', 'kf']}}
  ]);
});

test('Reset clears the draft, emits reset and draft-change, and does not apply', async ({page}) => {
  await openStory(page, DEFAULT);
  const resets = await captureEvents(page, RESET);
  const drafts = await captureEvents(page, DRAFT);
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Reset'}).click();
  expect(await resets()).toEqual([{}]);
  expect((await drafts()).at(-1).values).toEqual({state: [], timeframe: '7', agent: []});
  await expect(agentCx(page)).not.toBeChecked();
  expect(await applied()).toEqual([]);
});

test('A new groups value discards the draft', async ({page}) => {
  await openStory(page, DEFAULT);
  await agentCx(page).uncheck();
  await expect(agentCx(page)).not.toBeChecked();
  await setProps(page, {
    groups: [{id: 'agent', legend: 'Agent', type: 'checkbox', options: [{value: 'cx', label: 'MyNow Hub CX Agent', count: 702}], value: ['cx']}]
  });
  await expect(agentCx(page)).toBeChecked();
});

test('Without a count the button reads Show results, and one result uses the singular', async ({page}) => {
  await openStory(page, DEFAULT);
  await setProps(page, {resultCount: null});
  await expect(host(page).getByRole('button', {name: 'Show results'})).toBeVisible();
  await setProps(page, {resultCount: 1});
  await expect(host(page).getByRole('button', {name: 'Show 1 result', exact: true})).toBeVisible();
});

test('Empty groups show No options and a zero result count', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--empty');
  await expect(host(page).getByText('No options')).toBeVisible();
  await expect(host(page).getByRole('button', {name: 'Show 0 results'})).toBeVisible();
});

test('Keyboard: Space toggles a checkbox row and focus shows a ring', async ({page}) => {
  await openStory(page, DEFAULT);
  const knowledge = host(page).getByRole('checkbox', {name: /Knowledge Finder/});
  await tabTo(page, knowledge);
  expect(await knowledge.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  const drafts = await captureEvents(page, DRAFT);
  await page.keyboard.press('Space');
  await expect(knowledge).toBeChecked();
  expect((await drafts()).at(-1).values.agent).toEqual(['cx', 'kf']);
});

test('Checked rows use the selection colours in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, DEFAULT);
  const checked = await agentCx(page).evaluate((el) => getComputedStyle(el.closest('label')).backgroundColor);
  const unchecked = await host(page)
    .getByRole('checkbox', {name: /Resolution Retriever/})
    .evaluate((el) => getComputedStyle(el.closest('label')).backgroundColor);
  expect(checked).not.toBe(unchecked);
});

test('Long labels wrap, rows are 44px tall, and nothing overflows at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--long-text', {width: 320});
  await expectNoOverflow(page);
  const row = await host(page)
    .getByRole('checkbox', {name: /Newly onboarded/})
    .evaluate((el) => el.closest('label').getBoundingClientRect().height);
  expect(row).toBeGreaterThanOrEqual(44);
});

test('In a bottom sheet, Show results applies the draft from inside the sheet', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--in-sheet', {width: 390});
  await expect(page.getByRole('dialog', {name: 'Filters'})).toBeVisible();
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Show 42 results'}).click();
  expect(await applied()).toHaveLength(1);
});

test('In a drawer, Apply emits the draft', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--in-drawer', {width: 1280});
  const applied = await captureEvents(page, APPLY);
  await host(page).getByRole('button', {name: 'Show 42 results'}).click();
  expect(await applied()).toEqual([{values: {state: ['open', 'faulted'], timeframe: '14', agent: ['cx']}}]);
});

test('Keyboard: Enter on Show results applies the draft', async ({page}) => {
  await openStory(page, DEFAULT);
  const applied = await captureEvents(page, APPLY);
  await tabTo(page, host(page).getByRole('button', {name: 'Show 42 results'}));
  await page.keyboard.press('Enter');
  expect(await applied()).toHaveLength(1);
});

test('Each fieldset is named by its legend', async ({page}) => {
  await openStory(page, DEFAULT);
  await expect(host(page).getByRole('group', {name: 'State'})).toBeVisible();
  await expect(host(page).getByRole('group', {name: 'Timeframe'})).toBeVisible();
  await expect(host(page).getByRole('group', {name: 'Agent'})).toBeVisible();
});

test('Empty and null groups render without errors', async ({page}) => {
  await openStory(page, DEFAULT);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await setProps(page, {groups: []});
  await expect(host(page).getByRole('button', {name: 'Show 42 results'})).toBeVisible();
  await setProps(page, {groups: null});
  await expect(host(page).getByRole('button', {name: 'Show 42 results'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('An equal fresh groups array keeps the user edit', async ({page}) => {
  await openStory(page, DEFAULT);
  await agentCx(page).uncheck();
  const fresh = await host(page).evaluate((el) => JSON.parse(JSON.stringify(el.groups)));
  await setProps(page, {groups: fresh});
  await expect(agentCx(page)).not.toBeChecked();
});

test('Forced colours: the count and label in a checked row share one colour', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, DEFAULT);
  const [count, label] = await agentCx(page).evaluate((el) => {
    const row = el.closest('label');
    return [getComputedStyle(row.querySelector('.count')).color, getComputedStyle(row.querySelector('.check-label')).color];
  });
  expect(count).toBe(label);
});

test('In a 390x360 sheet the Show button is visible without scrolling', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--in-sheet', {width: 390});
  await page.setViewportSize({width: 390, height: 360});
  const box = await host(page).getByRole('button', {name: 'Show 42 results'}).boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(360);
});

test('Touch targets: rows and actions are 44px on a phone, and shorter on a wide screen in a narrow box', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1280});
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.style.width = '300px';
  });
  const wide = await agentCx(page).evaluate((el) => el.closest('label').getBoundingClientRect().height);
  const reset = await host(page).getByRole('button', {name: 'Reset'}).boundingBox();
  expect(wide).toBeLessThan(44);
  expect(reset.height).toBeLessThan(44);
  await openStory(page, DEFAULT, {width: 390});
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.style.width = '300px';
  });
  const phone = await agentCx(page).evaluate((el) => el.closest('label').getBoundingClientRect().height);
  const resetPhone = await host(page).getByRole('button', {name: 'Reset'}).boundingBox();
  expect(phone).toBeGreaterThanOrEqual(44);
  expect(resetPhone.height).toBeGreaterThanOrEqual(44);
});

// The focused element (searched through shadow roots), its box, the refine footer box and
// whether the footer's own hit test at the element's centre lands on it.
const focusState = (page) =>
  page.evaluate(() => {
    const refine = document.querySelector('x-2350307-dashboar-dashboard-boilerplate-refine-panel');
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    const foot = refine.shadowRoot.querySelector('.foot').getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let hit = document.elementFromPoint(cx, cy);
    while (hit?.shadowRoot?.elementFromPoint && hit.shadowRoot.elementFromPoint(cx, cy)) hit = hit.shadowRoot.elementFromPoint(cx, cy);
    const inFoot = refine.shadowRoot.querySelector('.foot').contains(el);
    return {
      tag: el.tagName,
      name: el.getAttribute('aria-label') || el.textContent.trim() || el.closest('label')?.textContent.trim() || el.tagName,
      rect: {top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right},
      foot: {top: foot.top, bottom: foot.bottom, left: foot.left, right: foot.right},
      inFoot,
      hitIsFocused: hit === el || el.contains(hit) || (hit?.getRootNode?.().host === el)
    };
  });

test('In a 390x360 sheet no focused control is hidden behind the sticky actions', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--in-sheet', {width: 390});
  await page.setViewportSize({width: 390, height: 360});
  const failures = [];
  const visited = [];
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab');
    const state = await focusState(page);
    visited.push(state.name);
    if (state.name === 'Close' || state.name === 'Close filters') break;
    const r = state.rect;
    const f = state.foot;
    const overlaps = r.top < f.bottom && r.bottom > f.top && r.left < f.right && r.right > f.left;
    if (state.tag === 'DIV') {
      // The overlay body is a keyboard scroll region that spans behind the footer. It only needs a visible strip above the footer.
      if (Math.min(r.bottom, f.top) - r.top <= 0) failures.push(`${state.name}: no visible part of scroll region above foot`);
    } else if (state.inFoot) {
      // Actions in the footer must be on top: the hit test at their centre returns them.
      if (!state.hitIsFocused) failures.push(`${state.name}: covered at its centre`);
    } else if (overlaps) {
      failures.push(`${state.name}: rect ${JSON.stringify(r)} intersects foot ${JSON.stringify(f)}`);
    }
  }
  const reached = (label) => visited.some((name) => name.includes(label));
  expect(reached('MyNow Hub CX Agent')).toBe(true);
  expect(reached('Knowledge Finder')).toBe(true);
  expect(reached('Show 42 results')).toBe(true);
  expect(failures).toEqual([]);
});

test('Standalone at 320 the actions are not sticky', async ({page}) => {
  await openStory(page, DEFAULT, {width: 320});
  const position = await host(page).evaluate((el) => getComputedStyle(el.shadowRoot.querySelector('.foot')).position);
  expect(position).toBe('static');
});

test('The drawer body does not scroll horizontally at 320px', async ({page}) => {
  await openStory(page, 'components-organisms-refine-panel--in-drawer', {width: 320});
  const overflow = await host(page).locator('.panel').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const bodyOverflow = await page
    .locator('x-2350307-dashboar-dashboard-boilerplate-overlay-panel')
    .evaluate((el) => {
      const body = el.shadowRoot.querySelector('.body');
      return body.scrollWidth - body.clientWidth;
    });
  expect(bodyOverflow).toBeLessThanOrEqual(0);
  // The action bar bleeds to both body edges (within 1px), so its divider spans the full body width.
  const bleed = await page
    .locator('x-2350307-dashboar-dashboard-boilerplate-overlay-panel')
    .evaluate((el, tag) => {
      const body = el.shadowRoot.querySelector('.body');
      const foot = el.querySelector(tag).shadowRoot.querySelector('.foot');
      const b = body.getBoundingClientRect();
      const f = foot.getBoundingClientRect();
      return {left: f.left - b.left, right: b.right - f.right};
    }, HOST);
  expect(Math.abs(bleed.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(bleed.right)).toBeLessThanOrEqual(1);
});

test('Default at 1280 aligns the first label with the panel and keeps space above the divider', async ({page}) => {
  await openStory(page, DEFAULT, {width: 1280});
  const m = await host(page).evaluate((el) => {
    const root = el.shadowRoot;
    const panel = root.querySelector('.panel').getBoundingClientRect();
    const label = root.querySelector('.check').getBoundingClientRect();
    const fieldsets = root.querySelectorAll('.region fieldset');
    const lastRow = fieldsets[fieldsets.length - 1].getBoundingClientRect();
    const divider = root.querySelector('.foot').getBoundingClientRect().top;
    return {labelOffset: label.left - panel.left, gapAboveDivider: divider - lastRow.bottom};
  });
  expect(Math.abs(m.labelOffset)).toBeLessThanOrEqual(1);
  expect(m.gapAboveDivider).toBeGreaterThanOrEqual(28);
});
