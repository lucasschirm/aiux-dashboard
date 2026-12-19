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

/**
 * Opens a story in isolation and waits for it to render. Fails if Storybook
 * shows its error display. Returns the uncaught page errors and console errors
 * seen since this call. The widget runtime logs a failed render as a console
 * error, so console errors are needed to catch it.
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
  await page.goto(`/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`);
  await page.waitForSelector('body.sb-show-main, body.sb-show-errordisplay');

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
  });
  await page.waitForLoadState('networkidle');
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
