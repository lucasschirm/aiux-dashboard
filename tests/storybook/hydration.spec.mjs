import {expect, test} from '@playwright/test';
import {hydrate, PREFIX, startSsrServer} from './support/ssr.mjs';

const PHONE = {width: 390, height: 844};
const DESKTOP = {width: 1366, height: 900};
const options = [
  {value: 'now-learning', label: 'Now Learning', count: 2},
  {value: 'store', label: 'Store', count: 1}
];
const MULTI = {
  component: 'components/molecules/multi-select/multi-select.js',
  tag: 'multi-select',
  props: {label: 'Source system', options, value: ['store']}
};

// One server for the file: its sources are transformed once.
test.describe.configure({mode: 'default'});
let server;
test.beforeAll(async () => {
  server = await startSsrServer();
});
test.afterAll(async () => {
  await server?.close();
});

const host = (page) => page.locator(`${PREFIX}multi-select`);
const updated = (page) => page.evaluate((name) => document.querySelector(name).hasUpdated, `${PREFIX}multi-select`);

test('Server markup hydrates on a phone and becomes the sheet trigger', async ({page}) => {
  await page.setViewportSize(PHONE);
  const errors = await hydrate(page, server, {
    ...MULTI,
    // The server cannot know the viewport: it sends the field, which a phone does not show meanwhile.
    before: async () => {
      await expect(host(page).locator('.ms-field')).toBeAttached();
      await expect(host(page).locator('.ms-field')).toBeHidden();
    }
  });
  await expect(host(page).locator('.ms-trigger')).toBeVisible();
  await expect(host(page).locator('.ms-field')).toHaveCount(0);
  expect(await updated(page)).toBe(true);
  expect(errors).toEqual([]);
  await host(page).locator('.ms-trigger').click();
  await expect(page.getByRole('dialog', {name: 'Source system'})).toBeVisible();
});

test('A press on the server markup before hydration does not leave it stuck', async ({page}) => {
  await page.setViewportSize(DESKTOP);
  const errors = await hydrate(page, server, {
    ...MULTI,
    before: () => host(page).locator('.ms-input').click()
  });
  await expect.poll(() => updated(page)).toBe(true);
  await host(page).locator('.ms-input').click();
  await expect(host(page).getByRole('listbox')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Server markup hydrates on a desktop, and crossing 40rem switches the layout', async ({page}) => {
  await page.setViewportSize(DESKTOP);
  const errors = await hydrate(page, server, MULTI);
  await expect(host(page).locator('.ms-field')).toBeVisible();
  await page.setViewportSize(PHONE);
  await expect(host(page).locator('.ms-trigger')).toBeVisible();
  await page.setViewportSize(DESKTOP);
  await expect(host(page).locator('.ms-field')).toBeVisible();
  expect(errors).toEqual([]);
});

// Hydration keeps the server's attributes, so an id made up afresh on the client points at nothing.
for (const [tag, fixture] of [
  ['multi-select', MULTI],
  ['combobox', {component: 'components/molecules/combobox/combobox.js', tag: 'combobox', props: {label: 'User', options, value: 'store'}}]
]) {
  test(`The ids of a hydrated ${tag} still point at each other`, async ({page}) => {
    await page.setViewportSize(DESKTOP);
    // The server has rendered before, as a running one has; the browser starts afresh.
    await hydrate(page, server, fixture);
    await hydrate(page, server, fixture);
    const input = page.locator(`${PREFIX}${tag}`).getByRole('combobox');
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /./);
    const missing = await input.evaluate((el) => {
      const root = el.getRootNode();
      const lost = ['aria-activedescendant', 'aria-controls', 'aria-describedby'].filter((name) => {
        const id = el.getAttribute(name);
        return id && !root.getElementById(id);
      });
      if (!root.querySelector(`label[for="${el.id}"]`)) lost.push('label');
      return lost;
    });
    expect(missing).toEqual([]);
  });
}

// The other components this change touches, with their children, at both widths.
const feed = (pending) => ({
  component: 'components/templates/feed-template/feed-template.js',
  tag: 'feed-template',
  props: {
    data: {
      preview: {user: 'onecx_user018', pending},
      directory: [{value: 'onecx_user018', label: 'OneCX User018'}],
      feed: {state: 'ready', items: []}
    }
  }
});
const OTHERS = [
  ['combobox with a value', {component: 'components/molecules/combobox/combobox.js', tag: 'combobox', props: {label: 'User', options, value: 'store'}}],
  ['feed template', feed(false)],
  ['feed template while loading', feed(true)],
  [
    'leaderboard template',
    {
      component: 'components/templates/leaderboard-template/leaderboard-template.js',
      tag: 'leaderboard-template',
      props: {data: {filters: {source: {options, value: ['store']}, type: {options, value: []}}, rows: []}}
    }
  ]
];
for (const [name, fixture] of OTHERS) {
  for (const [width, viewport] of [['phone', PHONE], ['desktop', DESKTOP]]) {
    test(`Server markup of the ${name} hydrates on a ${width}`, async ({page}) => {
      await page.setViewportSize(viewport);
      const errors = await hydrate(page, server, fixture);
      // Every element of the tree, through the shadow roots, finishes its first update.
      await expect
        .poll(() =>
          page.evaluate((prefix) => {
            const stuck = [];
            const walk = (root) => {
              for (const el of root.querySelectorAll('*')) {
                if (el.localName.startsWith(prefix) && !el.hasUpdated) stuck.push(el.localName.slice(prefix.length));
                if (el.shadowRoot) walk(el.shadowRoot);
              }
            };
            walk(document);
            return stuck;
          }, PREFIX)
        )
        .toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}
