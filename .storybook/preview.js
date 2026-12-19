import {createMockRouter, DEFAULT_MOCKS, restMock, widgetMock} from './aiux-mocks.mjs';
import {installAiuxMocks} from './install-aiux-mocks.js';

// The framework reads these before rendering any AIUX element.
globalThis.__TAILWIND_CSS_URL__ = '/__aiux/styles/tailwindStyles.css';
globalThis.__APP_TAILWIND_CSS_URL__ = '/__aiux/app/app-tailwind.css';

const fontsLink = document.createElement('link');
fontsLink.rel = 'stylesheet';
fontsLink.href = '/__aiux/styles/fonts.css';
document.head.append(fontsLink);

const router = createMockRouter({defaults: DEFAULT_MOCKS});
await installAiuxMocks(router);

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
  }
};

/** @type {import('@storybook/web-components-vite').Preview} */
const preview = {
  parameters: {
    layout: 'padded'
  },
  loaders: [
    async ({parameters}) => {
      router.setStoryMocks(parameters.aiux?.mocks ?? []);
      return {};
    }
  ]
};

export default preview;
