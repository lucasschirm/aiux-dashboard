import {html} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import '../../components/templates/admin-template/admin-template.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import {ADMIN_ENTITIES} from '../../data/admin-mock.js';
import {deleteRecord, queryEntity, saveRecord} from '../../data/admin-service.js';
import {encodeConditions, normalizeQuery} from '../../data/admin-query.js';
import {messages} from './messages.js';
import {appliedConditions, saveErrorMessage, toAdminData} from './view-model.js';

const {global} = decorators;

/**
 * The Admin route. The URL holds the tab, the field filter conditions (`query`)
 * and the page. The save result and the toast are presentation state the page
 * keeps for the template; they are not in the URL.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-admin-page')
@global(false)
export default class AdminPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    tab: {type: 'enum', values: [...ADMIN_ENTITIES], default: ADMIN_ENTITIES[0]},
    query: {type: 'string', default: '', normalize: normalizeQuery},
    page: {type: 'int', default: 1, min: 1}
  };

  static title() {
    return messages().title;
  }

  static async loadResult(state) {
    return queryEntity({entity: state.tab, conditions: appliedConditions(state), page: state.page});
  }

  // The result of the last save, answered to the template with the same saveId.
  @state() _saveStatus = null;

  // The toast for the last save or delete. A new object shows again.
  @state() _toast = null;

  render() {
    const data = toAdminData(this.result, this.state, messages(), {
      error: this.loadError,
      saveStatus: this._saveStatus,
      toast: this._toast
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-admin-template
      .data=${data}
      @dbp-admin:tab-change=${(event) => this.setUrlState({tab: event.detail.tab, query: '', page: 1})}
      @dbp-admin:filters-apply=${(event) => this.setUrlState({query: encodeConditions(event.detail.conditions)})}
      @dbp-admin:page-change=${(event) => this.setUrlState({page: event.detail.page, query: this._canonicalQuery()})}
      @dbp-admin:refresh=${() => this.reload()}
      @dbp-admin:save=${(event) => this._onSave(event.detail)}
      @dbp-admin:delete=${(event) => this._onDelete(event.detail)}
    ></x-2350307-dashboar-dashboard-boilerplate-admin-template>`;
  }

  // The URL's query holding only the conditions this tab allows, so a push never writes back a dropped one.
  _canonicalQuery() {
    return encodeConditions(appliedConditions(this.state));
  }

  // Every save is answered with the same saveId, also when the service throws,
  // so the editor never stays in its saving state. The answer is set before the
  // reload, so the panel closes with the new row already on its way.
  async _onSave(detail) {
    const {entity, values, mode, saveId, id} = detail ?? {};
    let outcome;
    try {
      // `id` is the record's id as opened (null for a new record); the template sends it in edit mode.
      outcome = await saveRecord({entity, values, mode, recordId: id ?? null});
    } catch {
      outcome = {ok: false, code: 'failed'};
    }
    const text = messages();
    if (!outcome.ok) {
      this._saveStatus = {state: 'error', saveId, message: saveErrorMessage(text, entity, outcome)};
      return;
    }
    this._saveStatus = {state: 'saved', saveId};
    this._toast = {tone: 'success', message: text.tabs[entity].sentences.saved};
    await this.reload();
  }

  // A delete reloads the tab. When the page emptied, the service clamps the
  // page to the last one left, and the URL follows it.
  async _onDelete({entity, id}) {
    const text = messages();
    const sentences = text.tabs[entity]?.sentences;
    // Only the four entities have a delete sentence; any other entity is not a record of this page.
    if (!sentences) return;
    let outcome;
    try {
      outcome = await deleteRecord({entity, id});
    } catch {
      outcome = {ok: false};
    }
    if (!outcome.ok) {
      this._toast = {tone: 'error', message: sentences.deleteFailed};
      await this.reload();
      return;
    }
    this._toast = {tone: 'success', message: sentences.deleted};
    await this.reload();
    const shown = this.result?.pagination?.page;
    if (shown && shown !== this.state.page) {
      await this.setUrlState({page: shown, query: this._canonicalQuery()}, {replace: true});
    }
  }
}
