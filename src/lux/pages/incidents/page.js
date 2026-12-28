import {html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {keyed} from 'lit/directives/keyed.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import '@servicenow/aiux/aiux-components-list';
import {DashboardPage} from '../shared/dashboard-page.js';
import {messages} from './messages.js';
import {openRecord} from './open-record.js';
import {listControlHref} from './list-control.js';
import {safeHref} from '../../components/shared/url.js';
import {redirectTarget, toListQuery, toQueryParam} from './view-model.js';

const {global} = decorators;

/**
 * The Incidents list route (/incidents). The packaged connected list loads the
 * `incident` table; the URL holds the query (`query`, `all` for no filter). Opening a
 * row or New goes to the form route, and any other record opens in a new tab.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-incidents-page')
@global(false)
export default class IncidentsPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    query: {type: 'string', default: ''}
  };

  // The list reads its own data, so the page has nothing to load.
  static async loadResult() {
    return null;
  }

  static title() {
    return messages().title;
  }

  // The list renders in the browser only. When server-rendered, `aiux-list-connected` does not
  // take over its own table: the empty server copy stays and a second one is added beside it.
  @state() _hydrated = false;

  firstUpdated(changed) {
    super.firstUpdated(changed);
    this._hydrated = true;
  }

  // The list options are built once: a new object on each render would make the list reconfigure.
  _listOptions = null;

  get listOptions() {
    if (!this._listOptions) {
      this._listOptions = {
        heading: messages().title,
        headerSize: 'lg',
        showSplitViewButton: true,
        // Without these the list has no New button or other UI actions.
        useUIActions: true,
        coreUIPage: true
      };
    }
    return this._listOptions;
  }

  // The package listens for the list control event without capture, and it navigates to a route this
  // app does not have. This capture listener runs first, so a record that exists opens in a new tab.
  _listControlListener = {
    capture: true,
    handleEvent: event => this._onListControlClicked(event)
  };

  // The list owns its query once it has started: binding each reported query back would load
  // everything twice. So the query is bound only when the route delivers new loader data (first
  // load, Back, the sidebar), and the list is then recreated so no earlier filter or grouping stays.
  _listQuery = null;
  _listKey = 0;

  willUpdate(changed) {
    const adopted = this._adoptedLoaderData;
    super.willUpdate(changed);
    if (this._listQuery === null || adopted !== this._adoptedLoaderData) {
      this._listQuery = toListQuery(this.state.query);
      this._listKey += 1;
    }
  }

  // The list reports the query it resolved (filters and sort). Writing it back keeps a
  // reload or Back on the same filter; an empty query is written as "all", not as the default.
  _onQueryUpdated(event) {
    return this.setUrlState({query: toQueryParam(event.detail.query)}, {replace: true});
  }

  // A link or New asks to open a record. The list does not navigate, so the page does.
  _onReferenceLinkClicked(event) {
    openRecord(event.detail, this.basePath);
  }

  // The configure list control action asks for a record. Only an existing record is handled here;
  // without one the packaged list keeps its own behaviour (the classic new-record form).
  _onListControlClicked(event) {
    const href = listControlHref(event.currentTarget.listController?.listControlSysId);
    if (!href) return;
    event.stopImmediatePropagation();
    window.open(href, '_blank', 'noopener');
  }

  // A server UI action asks to open a record, refresh the list, or leave for another page.
  _onRedirect(event) {
    const target = redirectTarget(event.detail?.redirect);
    if (target?.record) openRecord(target.record, this.basePath);
    else if (target?.refresh) event.currentTarget.refresh();
    else {
      const href = safeHref(target?.href);
      if (href) window.location.assign(href);
    }
  }

  render() {
    return html`<div class="flex h-full min-h-0 flex-col">
      ${this._hydrated ? keyed(this._listKey, html`<aiux-list-connected
        table="incident"
        .query=${this._listQuery}
        .listOptions=${this.listOptions}
        @aiux-list-connected:query-updated=${this._onQueryUpdated}
        @aiux-list-connected:reference-link-clicked=${this._onReferenceLinkClicked}
        @aiux-list-connected:redirect=${this._onRedirect}
        @aiux-list-connected:list-control-clicked=${this._listControlListener}
      ></aiux-list-connected>`) : nothing}
    </div>`;
  }
}
