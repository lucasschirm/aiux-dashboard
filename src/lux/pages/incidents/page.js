import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import '@servicenow/aiux/aiux-components-list';
import {DashboardPage} from '../shared/dashboard-page.js';
import {messages} from './messages.js';
import {openRecord} from './open-record.js';
import {safeHref} from '../../components/shared/url.js';
import {recordTarget, toListQuery, toQueryParam} from './view-model.js';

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

  // The list options are built once: a new object on each render would make the list reconfigure.
  _listOptions = null;

  get listOptions() {
    if (!this._listOptions) {
      this._listOptions = {heading: messages().title, headerSize: 'lg', showSplitViewButton: true};
    }
    return this._listOptions;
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

  // A server UI action that returns a redirect names a record, or only a URL.
  _onRedirect(event) {
    const redirect = event.detail?.redirect;
    const detail = {
      referenceTable: redirect?.type_metadata?.table,
      referenceSysId: redirect?.type_metadata?.sys_id
    };
    if (recordTarget(detail)) {
      openRecord(detail, this.basePath);
      return;
    }
    const url = safeHref(redirect?.url);
    if (url) window.location.assign(url);
  }

  render() {
    return html`<div class="flex h-full min-h-0 flex-col">
      <aiux-list-connected
        table="incident"
        .query=${toListQuery(this.state.query)}
        .listOptions=${this.listOptions}
        @aiux-list-connected:query-updated=${this._onQueryUpdated}
        @aiux-list-connected:reference-link-clicked=${this._onReferenceLinkClicked}
        @aiux-list-connected:redirect=${this._onRedirect}
      ></aiux-list-connected>
    </div>`;
  }
}
