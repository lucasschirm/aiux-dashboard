import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-execution-graph';
const CARD = 'x-2350307-dashboar-dashboard-boilerplate-execution-node';
const graph = (page) => page.locator(HOST);
const cards = (page) => graph(page).locator(CARD);
const edgesOf = (page) =>
  page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    return [...host.shadowRoot.querySelector('aiux-node-map').edges];
  });

test('The graph keeps its layout styles: block host, 16px heading, tertiary caption', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default', {width: 1280});
  await expect(graph(page)).toHaveCSS('display', 'block');
  const sizes = await page.evaluate(() => {
    const root = document.querySelector('#storybook-root').firstElementChild.shadowRoot;
    const heading = getComputedStyle(root.querySelector('h2.heading'));
    const caption = getComputedStyle(root.querySelector('p.caption'));
    return {headingSize: parseFloat(heading.fontSize), captionColour: caption.color};
  });
  expect(sizes.headingSize).toBeLessThanOrEqual(18);
  expect(sizes.captionColour).not.toBe('rgb(0, 0, 0)');
});

test('Each execution is drawn as a node card, and the caption says the failed path is highlighted', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  await expect(cards(page)).toHaveCount(18);
  await expect(graph(page).getByRole('status')).toHaveText('18 nodes · failed path highlighted');
});

test('A single execution reads "1 node" in the caption', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  await setProps(page, {nodes: [{id: 'only', kind: 'STEP', label: 'Only step', status: 'ok', turn: 0}]});
  await expect(graph(page).getByRole('status')).toHaveText('1 node');
});

test('A single failed node reads "1 node · failed path highlighted"', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  await setProps(page, {nodes: [{id: 'bad', kind: 'STEP', label: 'Failed step', status: 'error', turn: 0}]});
  await expect(graph(page).getByRole('status')).toHaveText('1 node · failed path highlighted');
});

test('One lit execution reads "1 execution lit; the rest are dimmed."', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--turn-filtered');
  await setProps(page, {
    nodes: [
      {id: 'a', kind: 'STEP', label: 'Turn zero', status: 'ok', turn: 0},
      {id: 'b', kind: 'STEP', label: 'Turn one', status: 'ok', turn: 1}
    ],
    turns: [{value: '0', label: 'Turn 0'}, {value: '1', label: 'Turn 1'}],
    turnFilter: '0'
  });
  await expect(graph(page).getByRole('status')).toHaveText('1 execution lit; the rest are dimmed.');
});

test('The graph is a labelled group with a visible heading, a toolbar and a minimap', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  await expect(graph(page).getByRole('group', {name: 'Execution graph'})).toHaveCount(1);
  await expect(graph(page).getByRole('heading', {name: 'Execution graph'})).toBeVisible();
  await expect(graph(page).locator('aiux-node-map')).toHaveAttribute('height', '560px');
  await expect(graph(page).locator('aiux-node-map-toolbar')).toHaveCount(1);
  await expect(graph(page).locator('aiux-node-map-minimap')).toHaveCount(1);
});

test('Keyboard Tab and Enter on the map select a node', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  const events = await captureEvents(page, 'dbp-execution-graph:select');
  await graph(page).locator('aiux-node-map').getByRole('application').focus();
  for (let i = 0; i < 40 && (await events()).length === 0; i += 1) {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
  }
  const selected = await events();
  expect(selected.length).toBeGreaterThan(0);
  expect(selected[0].id).toMatch(/^(plan|run|grp|llm|t0|gsdr|t2|t3|s\d)$/);
});

test('The graph opens framed at 100% on a node, even under CPU throttling', async ({page}) => {
  test.setTimeout(120000);
  // Slow the page 6x: the map initialises late, so framing must wait for it rather than for a timer.
  // A single navigation: a warm-up load first raced Storybook's reload under throttling.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: 6});
  try {
    await openStory(page, 'components-organisms-execution-graph--turn-filtered', {width: 320});
    await page.evaluate(async () => {
      await document.querySelector('#storybook-root').firstElementChild.updateComplete;
    });
    // The minimap's zoom menu shows the raw zoom: 100% once framed, never the fit level.
    await expect.poll(() => page.evaluate(() => {
      const host = document.querySelector('#storybook-root').firstElementChild.shadowRoot;
      return host.querySelector('aiux-node-map-minimap')?.shadowRoot?.textContent ?? '';
    }), {timeout: 60000}).toContain('100%');
    // The first failed card is drawn at 190px wide (100%) and its centre lies inside the map.
    // The pan to it can animate after the readout changes, so poll until it lands.
    const measure = () => page.evaluate(() => {
      const graph = document.querySelector('#storybook-root').firstElementChild;
      const mapBox = graph.shadowRoot.querySelector('aiux-node-map').getBoundingClientRect();
      const cards = [];
      const visit = (root) => {
        for (const el of root.querySelectorAll('*')) {
          if (el.tagName.toLowerCase() === 'x-2350307-dashboar-dashboard-boilerplate-execution-node') cards.push(el);
          if (el.shadowRoot) visit(el.shadowRoot);
        }
      };
      visit(graph.shadowRoot);
      const card = cards.find((c) => c.shadowRoot?.querySelector('.card.path'));
      if (!card) return null;
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return {
        width: rect.width,
        insideMap: cx >= mapBox.left && cx <= mapBox.right && cy >= mapBox.top && cy <= mapBox.bottom
      };
    });
    await expect.poll(async () => (await measure())?.insideMap, {timeout: 30000}).toBe(true);
    const framed = await measure();
    expect(framed.width).toBeGreaterThan(171);
    expect(framed.width).toBeLessThan(209);
  } finally {
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1});
  }
});

// Centre of the card whose text holds `label`, and the map's centre, in viewport pixels.
const cardCentres = (page, label) =>
  page.evaluate((label) => {
    const graph = document.querySelector('#storybook-root').firstElementChild;
    const map = graph.shadowRoot.querySelector('aiux-node-map').getBoundingClientRect();
    const cards = [];
    const visit = (root) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.tagName.toLowerCase() === 'x-2350307-dashboar-dashboard-boilerplate-execution-node') cards.push(el);
        if (el.shadowRoot) visit(el.shadowRoot);
      }
    };
    visit(graph.shadowRoot);
    const card = cards.find((c) => c.shadowRoot?.textContent?.includes(label));
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return {
      cx,
      cy,
      mx: map.left + map.width / 2,
      my: map.top + map.height / 2,
      inside: cx >= map.left && cx <= map.right && cy >= map.top && cy <= map.bottom
    };
  }, label);

// Waits until the card's centre stops moving (the pan eases after a drag), then returns it.
const settledCentre = async (page, label) => {
  let previous = null;
  await expect.poll(async () => {
    const c = await cardCentres(page, label);
    const still = previous !== null && c !== null && Math.hypot(c.cx - previous.cx, c.cy - previous.cy) < 1;
    previous = c;
    return still;
  }, {timeout: 30000}).toBe(true);
  return previous;
};

test('Selecting an off-screen node right after the graph is framed centres it', async ({page}) => {
  test.setTimeout(120000);
  await openStory(page, 'components-organisms-execution-graph--turn-filtered', {width: 320});
  const label = '9 calls';
  // Await the element's own update (which waits for framing and the view to be still), then select at once.
  await page.evaluate(async () => {
    await document.querySelector('#storybook-root').firstElementChild.updateComplete;
  });
  expect((await cardCentres(page, label))?.inside).toBe(false);
  await page.evaluate(() => {
    document.querySelector('#storybook-root').firstElementChild.selectedId = 'llm';
  });
  await expect.poll(async () => {
    const c = await cardCentres(page, label);
    return c ? Math.hypot(c.cx - c.mx, c.cy - c.my) : Infinity;
  }, {timeout: 30000}).toBeLessThan(40);
  // It must stay there once the pan has ended, not just pass through the centre.
  await page.waitForTimeout(1500);
  const end = await cardCentres(page, label);
  expect(Math.hypot(end.cx - end.mx, end.cy - end.my)).toBeLessThan(40);
});

test('Selecting a node in the same update as a same-ids refresh still centres it', async ({page}) => {
  test.setTimeout(120000);
  await openStory(page, 'components-organisms-execution-graph--turn-filtered', {width: 320});
  const label = '9 calls';
  await page.evaluate(async () => {
    await document.querySelector('#storybook-root').firstElementChild.updateComplete;
  });
  expect((await cardCentres(page, label))?.inside).toBe(false);
  // One update: a fresh nodes array with the same ids, and a new selection.
  await page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    host.nodes = host.nodes.map((node) => ({...node}));
    host.selectedId = 'llm';
  });
  await expect.poll(async () => {
    const c = await cardCentres(page, label);
    return c ? Math.hypot(c.cx - c.mx, c.cy - c.my) : Infinity;
  }, {timeout: 30000}).toBeLessThan(40);
  await page.waitForTimeout(1500);
  const end = await cardCentres(page, label);
  expect(Math.hypot(end.cx - end.mx, end.cy - end.my)).toBeLessThan(40);
});

test('A data refresh with the same ids keeps the user pan and does not re-frame', async ({page}) => {
  test.setTimeout(120000);
  await openStory(page, 'components-organisms-execution-graph--default', {width: 1280});
  await expect.poll(() => page.evaluate(() => {
    const host = document.querySelector('#storybook-root').firstElementChild.shadowRoot;
    return host.querySelector('aiux-node-map-minimap')?.shadowRoot?.textContent ?? '';
  }), {timeout: 60000}).toContain('100%');
  const label = 'Default VA Workflow';
  const framed = await cardCentres(page, label);
  // Drag the map so the card moves.
  const box = await graph(page).locator('aiux-node-map').boundingBox();
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX - 150, startY + 40, {steps: 12});
  await page.mouse.up();
  const dragged = await settledCentre(page, label);
  expect(Math.hypot(dragged.cx - framed.cx, dragged.cy - framed.cy)).toBeGreaterThan(40);
  // Reassign nodes with the same ids (a data refresh): no relayout, so no re-frame.
  const seconds = await page.evaluate(async () => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const started = performance.now();
    host.nodes = host.nodes.map((node) => ({...node}));
    await host.updateComplete;
    return (performance.now() - started) / 1000;
  });
  expect(seconds).toBeLessThan(1);
  await page.waitForTimeout(1500);
  const after = await settledCentre(page, label);
  expect(Math.hypot(after.cx - dragged.cx, after.cy - dragged.cy)).toBeLessThan(2);
});

test('Edges are mapped from {from, to}; the failed path is the failed nodes and their ancestors', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  const edges = await edgesOf(page);
  expect(edges.length).toBeGreaterThan(0);
  expect(edges[0].id).toBe(`${edges[0].source}-${edges[0].target}`);
  // Failed: plan, gsdr and s2, plus their ancestors run and plan. Path edges: plan-run, plan-gsdr, run-s2.
  expect(edges.filter((e) => e.status === 'error')).toHaveLength(3);
  await expect(cards(page).locator('.card.path')).toHaveCount(4);
});

test('The turn filter dims non-matching cards and their edges and emits turn-change', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--turn-filtered');
  // Turn 1 lights everything except t3 and s6-s9: 5 cards and 5 edges are dimmed.
  await expect(graph(page).locator('.card.dimmed')).toHaveCount(5);
  expect((await edgesOf(page)).filter((e) => e.opacity < 1)).toHaveLength(5);
  await expect(graph(page).getByRole('status')).toHaveText('13 executions lit; the rest are dimmed.');
  const events = await captureEvents(page, 'dbp-execution-graph:turn-change');
  await graph(page).getByRole('radio', {name: 'Turn 2'}).click();
  await expect.poll(events).toEqual([{value: '1'}]);
});

test('A turn click emits turn-change once and the inner toggle event does not reach the host', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--turn-filtered');
  const turns = await captureEvents(page, 'dbp-execution-graph:turn-change');
  const toggles = await captureEvents(page, 'dbp-toggle-pill:toggle');
  await graph(page).getByRole('radio', {name: 'Turn 2'}).click();
  await expect.poll(turns).toEqual([{value: '1'}]);
  // Give any second (bubbled) event time to arrive before counting.
  await page.waitForTimeout(100);
  expect(await turns()).toHaveLength(1);
  expect(await toggles()).toEqual([]);
});

test('The turn group is a radio group with one tab stop on the checked turn', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--turn-filtered');
  // The pill leaves tabindex unset when it is the tab stop, and writes -1 for the others.
  await expect(graph(page).locator('button[role="radio"]:not([tabindex])')).toHaveCount(1);
  await expect(graph(page).getByRole('radio', {name: 'Turn 1'})).toHaveAttribute('aria-checked', 'true');
  await expect(graph(page).locator('button[role="radio"][tabindex="-1"]')).toHaveCount(3);
});

test('Arrow keys move focus and emit turn-change, and wrap at the ends', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--turn-filtered');
  const events = await captureEvents(page, 'dbp-execution-graph:turn-change');
  await tabTo(page, graph(page).getByRole('radio', {name: 'Turn 1'}));
  await page.keyboard.press('ArrowRight');
  await expect.poll(events).toEqual([{value: '1'}]);
  await expect(graph(page).getByRole('radio', {name: 'Turn 2'})).toBeFocused();
  // From Turn 2: Left to Turn 1, Left to All turns, Left wraps to Outside turns.
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(events).toEqual([{value: '1'}, {value: '0'}, {value: 'all'}, {value: 'outside'}]);
  await expect(graph(page).getByRole('radio', {name: 'Outside turns'})).toBeFocused();
});

test('The selected node card is pressed and its path card count holds', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--selected');
  await expect(graph(page).locator('.card.pressed')).toHaveCount(1);
  await expect(graph(page).locator('.card.pressed')).toContainText('GSDR AI search tool');
  await expect(graph(page).locator('.card.path')).toHaveCount(4);
});

test('A group card has a dashed border and is distinct from a dimmed card in forced colours', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--turn-filtered');
  const group = cards(page).locator('.card.group');
  await expect(group).toHaveCount(1);
  expect(await group.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
  await page.emulateMedia({forcedColors: 'active'});
  expect(await group.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
  expect(await cards(page).locator('.card.dimmed').first().evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dotted');
});

test('The pressed card keeps SelectedItem colours in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-organisms-execution-graph--selected');
  const pressed = await graph(page).locator('.card.pressed').evaluate((el) => getComputedStyle(el).backgroundColor);
  const plain = await graph(page).locator('.card:not(.pressed):not(.path)').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pressed).not.toBe(plain);
});

test('The caption is a status region and omits the failed-path note when no node failed', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--default');
  await page.evaluate(async () => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.nodes = el.nodes.map((n) => ({...n, status: n.status === 'error' ? 'success' : n.status}));
    await el.updateComplete;
  });
  await expect(graph(page).getByRole('status')).toHaveText('18 nodes');
});

test('An empty graph shows the empty state instead of the map and the turn filter', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--empty');
  await expect(graph(page).getByText('No executions recorded', {exact: true})).toBeVisible();
  await expect(graph(page).locator('aiux-node-map')).toHaveCount(0);
  await expect(graph(page).getByRole('radio')).toHaveCount(0);
});

test('Long text fits a 320px container without horizontal overflow', async ({page}) => {
  await openStory(page, 'components-organisms-execution-graph--long-text', {width: 320});
  await expectNoOverflow(page);
});
