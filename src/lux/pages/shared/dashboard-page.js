import {css} from 'lit';
import {state} from 'lit/decorators.js';
import {navigate} from '@servicenow/aiux/aiux-client';
import {setDocumentTitle} from '../../utils/document-title.js';
import {readUrlState, toUrlQuery} from './url-state.js';
import {createLatest} from './latest.js';

function sameValue(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => item === b[index]);
  }
  return a === b;
}

function sameQuery(a, b) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Object]';

/**
 * Mixin for the route pages, applied to AIUXElement:
 * `class LogsPage extends DashboardPage(AIUXElement)`. It is a mixin, not a base
 * class, because the build only routes a page.js whose class visibly extends
 * AIUXElement (or `Mixin(AIUXElement)`); see docs/pages/conventions.md. A page sets:
 * - `static urlSchema` (see url-state.js),
 * - `static async loadResult(state, {params, basePath})`, which asks the service,
 * - `static title()`,
 * and writes its own `render()` from `this.state`, `this.result`,
 * `this.loadError`, `this.loading`, `this.basePath` and `this.params`.
 *
 * The route loader (`static loader`) reads the URL, so the server and the
 * client render the same state. Events call `setUrlState`, which writes the URL
 * with a shallow navigation and reloads through the service. Back and forward
 * re-run the loader; `willUpdate` adopts the new loader data and drops any
 * reload still in flight.
 */
export const DashboardPage = (Base) => class extends Base {
  static styles = css`
    :host {
      display: contents;
    }
  `;

  /** @type {import('./url-state.js').UrlSchema} */
  static urlSchema = {};

  static async loadResult() {
    throw new Error('loadResult must be implemented by the page');
  }

  static title() {
    return '';
  }

  /**
   * Route loader. Never throws: a failed load returns `error: true`. The
   * runtime's standalone self-run calls it unbound; without a page class there is
   * nothing to load, so it returns an empty error result.
   * @param {{query?: Record<string, string>, params?: object, basePath?: string, pagePath?: string}} ctx
   */
  static async loader(ctx = {}) {
    const Page = this;
    const params = ctx.params ?? {};
    const basePath = ctx.basePath ?? '';
    const pagePath = ctx.pagePath ?? '';
    if (!Page) return {state: {}, result: null, error: true, params, basePath, pagePath};
    const state = readUrlState(ctx.query, Page.urlSchema);
    try {
      const result = await Page.loadResult(state, {params, basePath});
      return {state, result, error: false, params, basePath, pagePath};
    } catch {
      return {state, result: null, error: true, params, basePath, pagePath};
    }
  }

  @state() state = {};
  @state() result = null;
  @state() loadError = false;
  @state() loading = false;
  params = {};
  basePath = '';
  pagePath = '';

  _adoptedLoaderData = undefined;
  _latest = createLatest();

  constructor() {
    super();
    this.state = readUrlState({}, this.constructor.urlSchema);
  }

  willUpdate(changed) {
    super.willUpdate?.(changed);
    // The base getter returns a fresh {} when nothing was delivered; adopt only real loader data.
    const data = this.loaderData;
    if (!isPlainObject(data) || !isPlainObject(data.state) || data === this._adoptedLoaderData) return;
    this._adoptedLoaderData = data;
    // Any reload still in flight belongs to the state this data replaces.
    this._latest.invalidate();
    this.loading = false;
    this.state = data.state;
    this.result = data.result ?? null;
    this.loadError = Boolean(data.error);
    this.params = data.params ?? {};
    this.basePath = data.basePath ?? '';
    this.pagePath = data.pagePath ?? '';
  }

  firstUpdated(changed) {
    super.firstUpdated?.(changed);
    setDocumentTitle(this.constructor.title());
  }

  /**
   * Merges `patch` into the state, writes the URL (shallow) when the URL
   * changes, and reloads. Changing any key other than `page` resets `page` to 1
   * unless the patch sets it.
   * @param {Record<string, any>} patch
   * @param {{replace?: boolean}} [options]
   */
  async setUrlState(patch, {replace = false} = {}) {
    const schema = this.constructor.urlSchema;
    const changesOtherKey = Object.keys(patch).some(
      (key) => key !== 'page' && !sameValue(this.state[key], patch[key])
    );
    const next = {...this.state, ...patch};
    if ('page' in schema && !('page' in patch) && changesOtherKey) next.page = 1;
    const before = toUrlQuery(this.state, schema);
    const query = toUrlQuery(next, schema);
    this.state = next;
    if (!sameQuery(before, query)) {
      navigate(this.pagePath, {shallow: true, replace, query});
    }
    await this.reload();
  }

  /** Reloads the current state. Only the newest reload may set the result. */
  async reload() {
    const {state, params, basePath} = this;
    this.loading = true;
    try {
      const outcome = await this._latest(
        new Promise((resolve) => resolve(this.constructor.loadResult(state, {params, basePath})))
      );
      if (!outcome.current) return;
      this.result = outcome.value;
      this.loadError = false;
      this.loading = false;
    } catch {
      this.loadError = true;
      this.loading = false;
    }
  }
};
