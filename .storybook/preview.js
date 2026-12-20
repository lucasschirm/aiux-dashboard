import {createMockRouter, DEFAULT_MOCKS, restMock, widgetMock} from './aiux-mocks.mjs';
import {installAiuxMocks} from './install-aiux-mocks.js';
import {AppTheme} from '../src/lux/theme.js';

// The framework reads these before rendering any AIUX element.
globalThis.__TAILWIND_CSS_URL__ = '/__aiux/styles/tailwindStyles.css';
globalThis.__APP_TAILWIND_CSS_URL__ = '/__aiux/app/app-tailwind.css';

// Stories sit on the card surface. Without a body background the dark
// theme renders on a transparent (white) canvas and axe measures text
// contrast against white.
const surface = document.createElement('style');
surface.id = 'playbook-surface';
// Fullscreen stories are page templates: they sit on the page background (base-200), the same surface the app
// layout paints, so a template shorter than the viewport does not end in a white band.
surface.textContent =
  'body{background:var(--color-base-100);color:var(--color-base-content);}' +
  'body.sb-main-fullscreen{background:var(--color-base-200);}';
document.head.append(surface);

const fontsLink = document.createElement('link');
fontsLink.rel = 'stylesheet';
fontsLink.href = '/__aiux/styles/fonts.css';
document.head.append(fontsLink);

const router = createMockRouter({defaults: DEFAULT_MOCKS});
await installAiuxMocks(router);

// Pages navigate through the app router (`navigate` from aiux-client). Without
// one, `navigate` does a full page load, which would leave the story. This stub
// records each call instead and keeps the iframe where it is; page specs read
// the calls with `navigations(page)` (tests/storybook/support/pages.mjs).
const navigations = [];
const {setGlobalRouter} = await import('@servicenow/aiux/aiux-client');
setGlobalRouter({
  currentPath: '/',
  navigate(path, options = {}) {
    const {query = {}, shallow = false, replace = false} = options;
    navigations.push({path, query: {...query}, shallow, replace});
    return Promise.resolve(true);
  },
  browserNavigate(url) {
    navigations.push({path: url, query: {}, shallow: false, replace: false, browser: true});
    return Promise.resolve(true);
  }
});

// Theme tokens (--color-base-100, --color-success, ...). The dev server injects
// these as <style> blocks; without them colours resolve to transparent or black.
// Loaded after installAiuxMocks so the runtime's first fetch goes through the mock.
const {generateThemeCSS} = await import('@servicenow/aiux/aiux-components-core');
const {generateThemeVariablesCSS} = await import('@servicenow/aiux/aiux-theme');
const themeBlocks = [
  // Base DaisyUI tokens (--color-base-100, ...). generateThemeCSS only emits
  // the per-theme overrides, so the base set comes from this helper. It must
  // come first: equal-specificity declarations later in <head> win, and the
  // app's own theme has to override these defaults.
  {id: 'aiux-theme-variables', css: generateThemeVariablesCSS()},
  ...generateThemeCSS(AppTheme)
];
for (const {id, css} of themeBlocks) {
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

// Platform calls made while the runtime boots, before the first story loader
// clears the router's log. Captured once, at the first loader call.
let bootUnmocked = null;

// Stories build mocks inside the browser (they hold functions), so expose the
// builders for Playwright's page.evaluate.
window.__aiuxMocks = {
  setStoryMocks: (mocks) => router.setStoryMocks(mocks),
  widgetMock,
  restMock,
  get calls() {
    return router.calls;
  },
  get unmocked() {
    return router.unmocked;
  },
  get bootUnmocked() {
    return [...(bootUnmocked ?? [])];
  },
  get navigations() {
    return navigations.map((entry) => ({...entry}));
  }
};

// The runtime scopes theme tokens to [data-theme] on both <html> and <body>
// (theme-service stampTheme), so the theme global stamps both.
function stampTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.setAttribute('data-theme', theme);
}

/** @type {import('@storybook/web-components-vite').Preview} */
const preview = {
  parameters: {
    layout: 'padded'
  },
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: ['light', 'dark'],
        dynamicTitle: true
      }
    }
  },
  initialGlobals: {theme: 'light'},
  decorators: [
    (story, {globals}) => {
      stampTheme(globals.theme === 'dark' ? 'dark' : 'light');
      return story();
    }
  ],
  loaders: [
    async ({parameters}) => {
      if (bootUnmocked === null) {
        bootUnmocked = [...router.unmocked];
      }
      router.setStoryMocks(parameters.aiux?.mocks ?? []);
      navigations.length = 0;
      return {};
    }
  ]
};

export default preview;
