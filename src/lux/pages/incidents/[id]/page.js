import {html, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import '@servicenow/aiux/aiux-components-record';
import {navigate} from '@servicenow/aiux/aiux-client';
import {icon} from '@servicenow/aiux-directive-icon';
import {DashboardPage} from '../../shared/dashboard-page.js';
import {safeHref} from '../../../components/shared/url.js';
import {messages} from '../messages.js';
import {openRecord} from '../open-record.js';
import {isRecordId} from '../view-model.js';

const {global} = decorators;

/**
 * The incident form route (/incidents/:id). `-1` is a new record. The packaged
 * record provider loads and saves the record; the header and form render it. The
 * page only answers the provider's open-record and open-list requests.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-incident-form-page')
@global(false)
export default class IncidentFormPage extends DashboardPage(AIUXElement) {
  static urlSchema = {};

  // The record provider loads the record itself, so the page has nothing to load.
  static async loadResult() {
    return null;
  }

  static title() {
    return messages().recordTitle;
  }

  // The record renders in the browser only. When server-rendered, `aiux-record-form` does not
  // take over its own markup: its "No form data available" box stays above the real form.
  @state() _hydrated = false;

  firstUpdated(changed) {
    super.firstUpdated(changed);
    this._hydrated = true;
  }

  // The provider asks to open a record: a reference link, or the record it has just
  // inserted. The current record is already on screen, so a request for it is ignored.
  // After an insert the `-1` entry is replaced, so Back cannot return to a blank form
  // and create a duplicate.
  _onOpenRecord = (table, sysId) => {
    const id = this.params?.id;
    if (table === 'incident' && sysId === id) return;
    openRecord({referenceTable: table, referenceSysId: sysId}, this.basePath, {replace: id === '-1'});
  };

  // The provider asks to open a list (after a delete, or from the header's History menu). Only the
  // incident list is in this app; any other opens as a classic list in a new tab.
  _onOpenList = (table, query) => {
    if (table === 'incident') {
      navigate('/incidents');
      return;
    }
    const search = query ? `?sysparm_query=${encodeURIComponent(query)}` : '';
    window.open(`/${encodeURIComponent(table)}_list.do${search}`, '_blank', 'noopener');
  };

  // An unmodified primary click uses the client router; any other click keeps the browser's behaviour.
  _onBackClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    navigate('/incidents');
  }

  render() {
    const m = messages();
    const id = this.params?.id ?? '';
    const back = html`<a
      class="aiux-btn aiux-btn-ghost aiux-btn-sm -ms-3 shrink-0 gap-1 self-start"
      href="${safeHref(`${this.basePath}/incidents`)}"
      @click=${this._onBackClick}
    >${icon({name: 'chevron-left-outline', size: 'sm', class: 'rtl:rotate-180'})}${m.back}</a>`;

    if (!isRecordId(id)) {
      return html`<div class="flex h-full min-h-0 flex-col gap-4 overflow-auto p-6">
        <h1 class="text-2xl font-semibold">${m.notFound}</h1>
        ${back}
      </div>`;
    }

    return html`<div class="flex h-full min-h-0 flex-col gap-4 overflow-auto p-6">
      ${back}
      ${this._hydrated ? html`<aiux-record-provider
        table="incident"
        .sysId=${id}
        .onOpenRecord=${this._onOpenRecord}
        .onOpenList=${this._onOpenList}
      >
        <!-- The header's host is min-height: 100%; an auto-height parent stops it filling the page. -->
        <div><aiux-record-header .suppressBreadcrumb=${true}></aiux-record-header></div>
        <aiux-record-form></aiux-record-form>
      </aiux-record-provider>` : nothing}
    </div>`;
  }
}
