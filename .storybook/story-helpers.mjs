// Helpers for stories, imported as '@playbook/story'. Stories render HTML
// strings (see the aiux-storybook-testing skill), so every attribute value
// must be escaped; arrays and objects go through JSON attributes.

import {resetMockStore} from '../src/lux/data/mock/store.js';
import {setMockLatency} from '../src/lux/data/mock/latency.js';

/** Escapes a value for use inside a double-quoted HTML attribute. */
export const attr = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

/** JSON-encodes and escapes a value for an Array/Object property attribute. */
export const json = (value) => attr(JSON.stringify(value ?? null));

export const THEMES = ['light', 'dark'];

// Route pages (src/lux/pages). The page's own loader runs in the story loaders,
// and the element receives that data before it connects, so it renders the
// state the URL names. `basePath` matches the app's base path.
const PAGE_BASE_PATH = '/aiux/dashboard-boilerplate';

/**
 * Every page story starts clean: the loader resets the in-memory mock stores
 * (Admin and Records mutate them, and Storybook keeps module state between
 * stories) and sets the latency sequence before the page's own loader runs.
 * @param {typeof import('@servicenow/aiux/aiux-components-core').AIUXElement} Page
 * @param {{query?: Record<string, string>, params?: object, pagePath?: string, latency?: number[]}} [options]
 */
export function pageStory(Page, {query = {}, params = {}, pagePath = '', latency = []} = {}) {
  return {
    loaders: [
      async () => {
        resetMockStore();
        setMockLatency(latency);
        return {
          loaderData: await Page.loader({query, params, basePath: PAGE_BASE_PATH, pagePath})
        };
      }
    ],
    render: (_args, {loaded}) => {
      const tag = customElements.getName?.(Page);
      if (!tag) throw new Error('pageStory: customElements.getName is unavailable for this page');
      const element = document.createElement(tag);
      element.setLoaderData(loaded.loaderData);
      return element;
    }
  };
}
