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
import {classicListHref, isRecordId, redirectOpensElsewhere, saveFollowUp} from '../view-model.js';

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

  // The id of the record whose save redirects to another table's record or list. That target
  // opens in a new tab, and this form then keeps its old data unless it reloads. Any other
  // save clears it, so a later link click is not mistaken for that redirect.
  _savedId = null;

  // A stable object: the provider registers its handlers once per load.
  _formHandlers = {
    onSubmitSucceeded: (_success, response) => {
      this._savedId = redirectOpensElsewhere(response) ? (this.params?.id ?? null) : null;
    },
  };

  // The provider asks to open a record: a reference link, or the record it has just
  // inserted. The current record is already on screen, so a request for it is ignored.
  // After an insert the `-1` entry is replaced, so Back cannot return to a blank form
  // and create a duplicate.
  _onOpenRecord = (table, sysId) => {
    const id = this.params?.id;
    if (table === 'incident' && sysId === id) return;
    const saved = this._takeSave();
    openRecord({referenceTable: table, referenceSysId: sysId}, this.basePath, {replace: id === '-1'});
    if (table !== 'incident') this._followUpAfterSave(saved);
  };

  // The provider asks to open a list (after a delete, or from the header's History menu). Only the
  // incident list is in this app; any other opens as a classic list in a new tab.
  _onOpenList = (table, query, querystring) => {
    const saved = this._takeSave();
    if (table === 'incident') {
      navigate('/incidents', {replace: true});
      return;
    }
    window.open(classicListHref(table, query, querystring), '_blank', 'noopener');
    this._followUpAfterSave(saved);
  };

  // True when the record on screen was saved since the last open request. The flag is
  // cleared either way, and a save made on another record never counts.
  _takeSave() {
    const saved = this._savedId !== null && this._savedId === this.params?.id;
    this._savedId = null;
    return saved;
  }

  // After a save opened another table's record or list in a new tab, the form still shows
  // the data from before the save. Reload it when that is safe; see saveFollowUp.
  _followUpAfterSave(saved) {
    const id = this.params?.id;
    const decision = saveFollowUp({saved, id, dirty: saved ? this._formDirty() : undefined});
    if (decision === 'leave') navigate('/incidents', {replace: true});
    if (decision === 'reload') this.renderRoot.querySelector('aiux-record-provider')?.reload();
  }

  // Whether the rendered form has unsaved changes, or undefined when that cannot be read yet.
  _formDirty() {
    try {
      return this.renderRoot.querySelector('aiux-record-form')._record.apis.form.isDirty();
    } catch {
      return undefined;
    }
  }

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
        .formHandlers=${this._formHandlers}
      >
        <!-- The header's host is min-height: 100%; an auto-height parent stops it filling the page. -->
        <div><aiux-record-header .suppressBreadcrumb=${true}></aiux-record-header></div>
        <aiux-record-form></aiux-record-form>
      </aiux-record-provider>` : nothing}
    </div>`;
  }
}
