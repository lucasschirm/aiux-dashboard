// Playwright helpers for driving Storybook stories in the browser.

import {globSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCsf} from 'storybook/internal/csf-tools';

const pageErrors = new WeakMap();
const PROJECT_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/**
 * Every story declared in src/lux, read from the CSF files on disk. Runs at
 * collection time, so the smoke test can create one test per story without a
 * server. The drift test checks this list against Storybook's index.
 */
export function storiesFromFiles() {
  return globSync('src/lux/**/*.stories.js', {cwd: PROJECT_ROOT})
    .sort()
    .flatMap((file) => {
      const code = readFileSync(`${PROJECT_ROOT}${file}`, 'utf8');
      let csf;
      try {
        csf = loadCsf(code, {fileName: file, makeTitle: (title) => title}).parse();
      } catch (error) {
        throw new Error(
          `${file}: cannot read stories (${error.message}). Every *.stories.js needs an explicit meta title.`,
          {cause: error}
        );
      }
      return csf.stories.map(({id, name}) => ({
        id,
        title: csf.meta.title,
        name,
        importPath: `./${file}`
      }));
    });
}

/** Lists every story (not docs) from Storybook's index. */
export async function listStories(request) {
  const response = await request.get('/index.json');
  const {entries} = await response.json();
  return Object.values(entries)
    .filter((entry) => entry.type === 'story')
    .map(({id, title, name, tags}) => ({id, title, name, tags}));
}

// Storybook's a11y addon runs axe in the preview after every render, for its
// panel. The tests run their own axe pass, so the addon's run only burns CPU
// and keeps the network busy loading axe-core. `a11y.manual` turns it off.
const TEST_GLOBALS = {'a11y.manual': '!true'};

/** The iframe URL of a story, with optional Storybook globals (`{theme: 'dark'}`). */
export function storyUrl(id, globals = {}) {
  const all = Object.entries({...globals, ...TEST_GLOBALS})
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
  return `/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=${all}`;
}

const inFlight = new WeakMap();

/** Counts the page's open network requests, so a wait can drain them. */
function trackRequests(page) {
  const state = {count: 0, idle: []};
  inFlight.set(page, state);
  const done = () => {
    state.count = Math.max(0, state.count - 1);
    if (state.count === 0) state.idle.splice(0).forEach((resolve) => resolve());
  };
  page.on('request', () => {
    state.count += 1;
  });
  page.on('requestfinished', done);
  page.on('requestfailed', done);
}

// Every test gets a fresh browser context, so the browser's HTTP cache starts
// empty and each story load fetches ~220 modules from the Storybook dev
// server: about 0.5 s of CPU per load on a single-threaded server that every
// worker shares, which made the server the suite's bottleneck. Responses that
// cannot change during a run are kept here, per worker, and served to later
// pages without reaching the server:
// - URLs with Vite's `?v=<hash>` (served `immutable`; a new hash is a new URL),
// - package fonts, icons and styles (static directories from node_modules).
const STATIC_PATH = /^\/(aiux\/assets\/core\/(fonts|icons)|__aiux\/styles)\//;
const responses = new Map();
const isCacheable = (url) => url.searchParams.has('v') || STATIC_PATH.test(url.pathname);

async function serveCachedResponses(page) {
  await page.route(isCacheable, async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') return route.fallback();
    const key = request.url();
    try {
      let cached = responses.get(key);
      if (!cached) {
        const response = await route.fetch();
        // The body comes back decoded, so drop the encoding and length headers.
        const headers = {...response.headers()};
        delete headers['content-encoding'];
        delete headers['content-length'];
        cached = {status: response.status(), headers, body: await response.body()};
        if (response.ok()) responses.set(key, cached);
      }
      await route.fulfill(cached);
    } catch (error) {
      // A test can end, or its page close, while a late module request is still
      // being fetched. Playwright then rejects with "Test ended", "Response has
      // been disposed" or "Target closed"; that request no longer matters.
      if (page.isClosed() || CLOSED_ERROR.test(String(error?.message))) return;
      throw error;
    }
  });
}

const CLOSED_ERROR = /Test ended|has been disposed|Target (page, context or browser )?(has been )?closed|Route is already handled/;

const preparedPages = new WeakSet();

async function preparePage(page, {cacheResponses}) {
  if (preparedPages.has(page)) return;
  preparedPages.add(page);
  trackRequests(page);
  // The dev server gzips every response on its single thread; uncompressed
  // responses over localhost cost it about 40% less CPU per story load.
  await page.setExtraHTTPHeaders({'Accept-Encoding': 'identity'});
  if (cacheResponses) await serveCachedResponses(page);
}

/**
 * Navigates to a story and waits until Storybook has finished it: loaders,
 * render, play function, its wait for finite animations, then the root
 * element's update, web fonts and any request still in flight. Fails if
 * Storybook shows its error display.
 *
 * This replaces a `networkidle` wait, which always cost 500 ms of silence on
 * top of the render and did not wait for play functions explicitly.
 *
 * `globals` are Storybook globals (`{theme: 'dark'}`). `cacheResponses` serves
 * immutable responses from the worker's cache; intercepting requests turns
 * the browser's own HTTP cache off for the page, so a test that loads several
 * stories in one page is faster without it.
 */
export async function gotoStory(page, id, {globals = {}, cacheResponses = true} = {}) {
  await preparePage(page, {cacheResponses});
  await page.goto(storyUrl(id, globals));
  await page.waitForFunction(
    (storyId) => {
      if (document.body?.classList.contains('sb-show-errordisplay')) return true;
      const render = window.__STORYBOOK_PREVIEW__?.currentRender;
      return render?.id === storyId && ['finished', 'errored', 'aborted'].includes(render.phase);
    },
    id,
    {polling: 'raf'}
  );

  const showsError = await page.evaluate(() =>
    document.body.classList.contains('sb-show-errordisplay')
  );
  if (showsError) {
    const message = await page
      .locator('#error-message')
      .textContent()
      .catch(() => '');
    throw new Error(`Storybook could not render "${id}": ${message}`);
  }

  await page.evaluate(async () => {
    const element = document.querySelector('#storybook-root')?.firstElementChild;
    await element?.updateComplete;
    await document.fonts?.ready;
  });
  const state = inFlight.get(page);
  if (state.count > 0) await new Promise((resolve) => state.idle.push(resolve));
}

/**
 * Opens a story in isolation and waits for it to render (see `gotoStory`).
 * Fails if Storybook shows its error display. Returns the uncaught page
 * errors and console errors seen since this call. The widget runtime logs a
 * failed render as a console error, so console errors are needed to catch it.
 */
export async function openStory(page, id, {width} = {}) {
  if (!pageErrors.has(page)) {
    const errors = [];
    pageErrors.set(page, errors);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
  }
  const errors = pageErrors.get(page);
  errors.length = 0;

  if (width) {
    await page.setViewportSize({width, height: 800});
  }
  await gotoStory(page, id);
  return {errors: [...errors]};
}

/** Platform calls the story made with no matching mock. */
export function unmocked(page) {
  return page.evaluate(() => [...window.__aiuxMocks.unmocked]);
}

/** Unmocked platform calls made during runtime boot, before any story loader. */
export function bootUnmocked(page) {
  return page.evaluate(() => [...window.__aiuxMocks.bootUnmocked]);
}

/** Platform calls the story made, optionally filtered by a path fragment. */
export async function calls(page, pathPart = '') {
  const all = await page.evaluate(() =>
    window.__aiuxMocks.calls.map((call) => ({...call}))
  );
  return all.filter((call) => call.path.includes(pathPart));
}

/** Replaces the current story's mocks with a single widget mock. */
export function setWidgetMock(page, tag, data, opts = {}) {
  return page.evaluate(
    ({tag, data, opts}) => {
      const {setStoryMocks, widgetMock} = window.__aiuxMocks;
      setStoryMocks([widgetMock(tag, data, opts)]);
    },
    {tag, data, opts}
  );
}
