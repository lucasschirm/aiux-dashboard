// Real-app smoke tests for the route pages: each route from the brief's routes
// table opens from a deep link with its URL state applied, the sidebar navigates,
// and Back restores the previous state. Run with `pnpm run test:app` against
// `pnpm run dev` (see playwright.app.config.mjs).
import {expect, test} from '@playwright/test';
import {FIRST_CONVERSATION_ID} from '../../src/lux/data/conversations-mock.js';

const APP = '/aiux/dashboard-boilerplate';
const TAG = (name) => `x-2350307-dashboar-dashboard-boilerplate-${name}`;

test.skip(!process.env.APP_USER || !process.env.APP_PASSWORD, 'APP_USER and APP_PASSWORD are required');

// Platform noise the dev server produces on every page, unrelated to the app.
const IGNORED = [
  /Permissions policy violation: unload/,
  /ws:\/\/[^ ]*\/amb/,
  /Failed to load resource/,
  // The instance's chat client script is missing (an instance asset, not this app).
  /AIEX:ChatLoader/
];

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !IGNORED.some((pattern) => pattern.test(message.text()))) {
      errors.push(message.text());
    }
  });
  return errors;
}

/** The `data` of the template rendered by the route page `route` (waits for it). */
async function templateData(page, route, template) {
  const handle = await page.waitForFunction(
    ([pageTag, templateTag]) => {
      const find = (root) => {
        for (const el of root.querySelectorAll('*')) {
          if (el.localName === pageTag) return el;
          if (el.shadowRoot) {
            const hit = find(el.shadowRoot);
            if (hit) return hit;
          }
        }
        return null;
      };
      const host = find(document);
      return host?.shadowRoot?.querySelector(templateTag)?.data ?? null;
    },
    [TAG(`${route}-page`), TAG(`${template}-template`)],
    {timeout: 30_000}
  );
  return handle.jsonValue();
}

/** Dispatches a template event the way the template itself would. */
function emitFromTemplate(page, route, template, type, detail) {
  return page.evaluate(
    ([pageTag, templateTag, eventType, eventDetail]) => {
      const find = (root) => {
        for (const el of root.querySelectorAll('*')) {
          if (el.localName === pageTag) return el;
          if (el.shadowRoot) {
            const hit = find(el.shadowRoot);
            if (hit) return hit;
          }
        }
        return null;
      };
      const target = find(document).shadowRoot.querySelector(templateTag);
      target.dispatchEvent(new CustomEvent(eventType, {bubbles: true, composed: true, detail: eventDetail}));
    },
    [TAG(`${route}-page`), TAG(`${template}-template`), type, detail]
  );
}

const DEEP_LINKS = [
  {route: 'overview', template: 'overview', path: '/overview?users=internal', title: 'Overview',
    check: (data) => expect(data.filters.selects.find((select) => select.id === 'cohort').value).toBe('internal')},
  {route: 'analytics', template: 'analytics', path: '/analytics?tab=agents', title: 'Analytics',
    check: (data) => expect(data.activeTab).toBe('agents')},
  {route: 'leaderboard', template: 'leaderboard', path: '/leaderboard?quick=under', title: 'Leaderboard',
    check: (data) => expect(data.initial.quickFilter).toBe('under')},
  {route: 'feed', template: 'feed', path: '/feed?user=onecx_user018', title: 'Feed',
    check: (data) => expect(data.preview.user).toBe('onecx_user018')},
  {route: 'records', template: 'records', path: '/records?state=faulted', title: 'Records',
    check: (data) => expect(data.applied.state).toBe('faulted')},
  {route: 'record-detail', template: 'record-detail', path: `/records/${FIRST_CONVERSATION_ID}?view=graph`, title: null,
    check: (data) => expect(data.view).toBe('graph')},
  {route: 'admin', template: 'admin', path: '/admin?tab=taxonomy', title: null,
    check: (data) => expect(data.defaultTab).toBe('taxonomy')},
  {route: 'logs', template: 'logs', path: '/logs?level=Error', title: 'Logs',
    check: (data) => expect(data.level).toBe('Error')}
];

for (const link of DEEP_LINKS) {
  test(`${link.path} opens with its URL state applied`, async ({page}) => {
    const errors = collectErrors(page);
    await page.goto(`${APP}${link.path}`);
    link.check(await templateData(page, link.route, link.template));
    if (link.title) await expect(page).toHaveTitle(link.title);
    else await expect(page).not.toHaveTitle('');
    expect(errors).toEqual([]);
  });
}

test('/home redirects to the Overview landing page', async ({page}) => {
  await page.goto(`${APP}/home`);
  await expect(page).toHaveURL(new RegExp(`${APP}/overview`));
  await templateData(page, 'overview', 'overview');
});

test('the sidebar opens Logs and marks it current', async ({page}) => {
  await page.goto(`${APP}/overview`);
  await templateData(page, 'overview', 'overview');
  const logs = page.getByRole('link', {name: 'Logs', exact: true}).or(page.getByRole('button', {name: 'Logs', exact: true})).first();
  await logs.click();
  await expect(page).toHaveURL(new RegExp(`${APP}/logs`));
  await templateData(page, 'logs', 'logs');
  await expect(logs).toHaveAttribute('aria-current', /page|true/);
});

test('Back after a level change on Logs restores the previous level', async ({page}) => {
  await page.goto(`${APP}/logs`);
  expect((await templateData(page, 'logs', 'logs')).level).toBeNull();
  await emitFromTemplate(page, 'logs', 'logs', 'dbp-logs:level-change', {level: 'Error'});
  await expect(page).toHaveURL(/level=Error/);
  await expect.poll(async () => (await templateData(page, 'logs', 'logs')).level).toBe('Error');
  await page.goBack();
  await expect(page).not.toHaveURL(/level=Error/);
  await expect.poll(async () => (await templateData(page, 'logs', 'logs')).level).toBeNull();
});

test.describe('on a phone', () => {
  test.use({viewport: {width: 390, height: 844}});

  // Only the server-rendered app shows this: the sheet trigger appears when the field has hydrated.
  test('Leaderboard applies a source picked in the sheet', async ({page}) => {
    const errors = collectErrors(page);
    await page.goto(`${APP}/leaderboard`);
    await templateData(page, 'leaderboard', 'leaderboard');
    // The trigger starts inside the collapsed Filters panel, where a role locator does not see it.
    await expect(page.locator(`${TAG('multi-select')} .ms-trigger`).first()).toBeAttached({timeout: 30_000});
    await page.getByRole('button', {name: /^Filters/}).click();
    await page.getByRole('button', {name: /^Source system/}).click();
    await page.getByRole('checkbox', {name: /^Store/}).check();
    await page.getByRole('button', {name: /^Done/}).click();
    await expect(page).toHaveURL(/sources=[^&]*Store/);
    expect(errors).toEqual([]);
  });
});
