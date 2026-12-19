// Vite preset that lets the real @servicenow/aiux runtime run inside Storybook
// without a ServiceNow instance. Each block maps to a spike finding (see the
// Storybook playbook plan, "Spike findings").

import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

// Finding 2: the three private packages, stubbed with the exports the public
// dev server stubs (public-dev-server/server/src/resolve-hook.js).
const PRIVATE_STUBS = {
  '@servicenow/ui-analytics-integrator': `
export function setConfigValue() {}
export function setApplication() {}
export function setUser() {}
export function setPage() {}
export function setPageProperties() {}
export function track() {}
`,
  '@servicenow/analytics-query-contract': `
export const FormattingSchema = {};
export const RuleSchema = {};
export const PresentationSchema = {};
export function convertQuestionToV1(question) { return question; }
export function convertV1ToV2(envelope) { return envelope; }
`,
  '@servicenow/mobile-app-bridge-lit': `
import {createContext} from '@lit/context';
export class MobileAppBridge {}
export const mobileAppBridgeContext = createContext(Symbol('mobileAppBridge'));
`
};

const STUB_PREFIX = '\0aiux-stub:';

const stubPlugin = {
  name: 'aiux-private-stubs',
  enforce: 'pre',
  resolveId(id) {
    return id in PRIVATE_STUBS ? STUB_PREFIX + id : null;
  },
  load(id) {
    return id.startsWith(STUB_PREFIX)
      ? PRIVATE_STUBS[id.slice(STUB_PREFIX.length)]
      : null;
  },
  // Finding 3: rewrite the literal, never `define` it (that creates a fake
  // `process` global, which makes the framework's isNode check true).
  transform(code) {
    return code.includes('process.env.AIUX_VERSION')
      ? code.replaceAll('process.env.AIUX_VERSION', 'undefined')
      : null;
  }
};

const isAppSource = (projectRoot, file) => {
  const normalized = path.resolve(file);
  if (normalized === path.join(projectRoot, 'tailwind.app.css')) {
    return true;
  }
  const srcLux = path.join(projectRoot, 'src', 'lux') + path.sep;
  return normalized.startsWith(srcLux) && normalized.endsWith('.js');
};

/**
 * Builds the app Tailwind delta (app-only and arbitrary-value classes) with the
 * framework's own `buildAppTailwind` and writes it to `outFile`. Writes an
 * empty file when the framework returns null (no sources to scan).
 */
export async function generateAppTailwind({projectRoot, outFile}) {
  const {buildAppTailwind} = await import(
    '@servicenow/aiux/aiux-sdk/src/build-runtime-manifest/build-tailwind/build-app-tailwind.js'
  );
  const clientDir = path.join(
    projectRoot,
    'node_modules',
    '.cache',
    'aiux-storybook',
    'client'
  );
  fs.mkdirSync(clientDir, {recursive: true});

  const written = await buildAppTailwind({
    projectRoot,
    fs,
    clientDir
  });

  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  if (written) {
    // The framework returns the file name inside clientDir, not a full path.
    fs.copyFileSync(path.resolve(clientDir, written), outFile);
  } else {
    fs.writeFileSync(outFile, '');
  }
  return outFile;
}

/**
 * Returns the Vite InlineConfig for the AIUX runtime. Merge it into Storybook's
 * config from `viteFinal`.
 */
export async function aiuxViteConfig({projectRoot}) {
  // Finding 1: the framework's own SWC transform (legacy decorators), resolved
  // from the project so it matches the installed @servicenow/aiux version.
  const req = createRequire(path.join(projectRoot, 'package.json'));
  const swcPath = req.resolve('@servicenow/aiux/aiux-commons/swc-transform');
  const {createSwcRollupPlugin} = await import(pathToFileURL(swcPath).href);

  const outFile = path.join(
    projectRoot,
    '.storybook',
    '.generated',
    'app-tailwind.css'
  );

  const regenerateOnChange = {
    name: 'aiux-app-tailwind-regenerate',
    configureServer(server) {
      server.watcher.add([
        path.join(projectRoot, 'src', 'lux'),
        path.join(projectRoot, 'tailwind.app.css')
      ]);
      let queue = Promise.resolve();
      server.watcher.on('change', (file) => {
        if (!isAppSource(projectRoot, file)) {
          return;
        }
        queue = queue
          .then(() => generateAppTailwind({projectRoot, outFile}))
          .then(() => server.ws.send({type: 'full-reload'}))
          .catch((error) => server.config.logger.error(String(error)));
      });
    }
  };

  return {
    plugins: [
      stubPlugin,
      {...createSwcRollupPlugin(), enforce: 'pre'},
      regenerateOnChange
    ],
    resolve: {
      alias: [
        {find: '@playbook/mocks', replacement: path.join(projectRoot, '.storybook', 'aiux-mocks.mjs')},
        {find: '@playbook/story', replacement: path.join(projectRoot, '.storybook', 'story-helpers.mjs')}
      ]
    },
    optimizeDeps: {
      // Finding 4: the runtime itself uses top-level await and dynamic imports.
      exclude: ['@servicenow/aiux'],
      include: [
        '@servicenow/aiux > @adobe/leonardo-contrast-colors',
        '@servicenow/aiux > sanitize-html'
      ]
    }
  };
}
