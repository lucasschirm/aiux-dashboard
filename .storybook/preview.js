import {createMockRouter, DEFAULT_MOCKS, restMock, widgetMock} from './aiux-mocks.mjs';
import {installAiuxMocks} from './install-aiux-mocks.js';
import {AppTheme} from '../src/lux/theme.js';

// The framework reads these before rendering any AIUX element.
globalThis.__TAILWIND_CSS_URL__ = '/__aiux/styles/tailwindStyles.css';
globalThis.__APP_TAILWIND_CSS_URL__ = '/__aiux/app/app-tailwind.css';

const fontsLink = document.createElement('link');
fontsLink.rel = 'stylesheet';
fontsLink.href = '/__aiux/styles/fonts.css';
document.head.append(fontsLink);

const router = createMockRouter({defaults: DEFAULT_MOCKS});
await installAiuxMocks(router);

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
  }
};

/** @type {import('@storybook/web-components-vite').Preview} */
const preview = {
  parameters: {
    layout: 'padded'
  },
  loaders: [
    async ({parameters}) => {
      if (bootUnmocked === null) {
        bootUnmocked = [...router.unmocked];
      }
      router.setStoryMocks(parameters.aiux?.mocks ?? []);
      return {};
    }
  ]
};

export default preview;
