// Hydrates server-rendered markup, as the running app does. Storybook only renders on the client, so it
// cannot show a hydration mismatch. See ssr-server.mjs.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const PREFIX = 'x-2350307-dashboar-dashboard-boilerplate-';

export function startSsrServer() {
  const child = spawn(process.execPath, [fileURLToPath(new URL('./ssr-server.mjs', import.meta.url))]);
  return new Promise((resolve, reject) => {
    let output = '';
    const read = (chunk) => {
      output += chunk;
      const url = output.match(/listening (\S+)/)?.[1];
      if (url) resolve({url, close: () => child.stdin.end()});
    };
    child.stdout.on('data', read);
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('exit', (code) => reject(new Error(`SSR server exited with ${code}: ${output}`)));
  });
}

/**
 * Opens a page holding the server's markup of `tag` (from `component`, a path under src/lux) and hydrates it.
 * `before` runs while the markup is still inert. Returns the errors the page raised.
 */
export async function hydrate(page, server, {component, tag, props, before}) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const fixture = JSON.stringify({component: `/src/lux/${component}`, tag: `${PREFIX}${tag}`, props});
  const response = await page.goto(`${server.url}/__ssr?fixture=${encodeURIComponent(fixture)}`);
  if (!response.ok()) throw new Error(await response.text());
  await page.waitForFunction(() => window.hydrate);
  await before?.(page);
  await page.evaluate(() => window.hydrate());
  return errors;
}
