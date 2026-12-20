import {html} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import {navigate} from '@servicenow/aiux/aiux-client';
import '../../../components/templates/record-detail-template/record-detail-template.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../../shared/dashboard-page.js';
import {getConversation, saveScore} from '../../../data/conversations-service.js';
import {messages} from './messages.js';
import {DEFAULT_VIEW, VIEWS, toRecordDetailData} from './view-model.js';

const {global} = decorators;

/**
 * The Record detail route (/records/:id). The URL holds the trace view, the turn
 * and the selected node; the conversation id is the route parameter. View and node
 * changes replace the history entry.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-record-detail-page')
@global(false)
export default class RecordDetailPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    view: {type: 'enum', values: [...VIEWS], default: DEFAULT_VIEW},
    // `turn` is read into the URL and kept for the graph's turn filter, which the template holds locally
    // and does not expose to the page yet (see the report); the view model ignores it.
    turn: {type: 'string', default: ''},
    // `node` is a free string: an id the trace does not have falls back to the default node in the view model.
    node: {type: 'string', default: ''}
  };

  // The message of a failed ID lookup, shown above the tabs until the next URL change.
  @state() lookupError = '';

  static title() {
    return messages().title;
  }

  static async loadResult(_state, {params}) {
    return getConversation(params?.id ?? '');
  }

  // Any URL change clears the lookup message: the page is showing a state the lookup no longer describes.
  setUrlState(patch, options) {
    this.lookupError = '';
    return super.setUrlState(patch, options);
  }

  // A known id opens that record through a full navigation, so the loader runs for it.
  // An unknown id stays on this record and shows the lookup message.
  async _lookup(value) {
    const found = await getConversation(value);
    if (found) {
      this.lookupError = '';
      navigate(`/records/${encodeURIComponent(value)}`, {shallow: false, query: {}, replace: false});
      return;
    }
    this.lookupError = messages().lookupNotFound(value);
  }

  // The template's score draft is answered with the saved value. An unknown node or an invalid score saves
  // nothing; the template keeps its draft (it has no error state for the score), so the next save may retry.
  async _saveScore(nodeId, score) {
    if (!this.result) return;
    const conversationId = this.result.id;
    try {
      await saveScore(conversationId, nodeId, score);
      // The user may have moved to another record while the save ran: only the record it saved for is updated.
      if (this.result?.id !== conversationId) return;
      this.result = {...this.result, scores: {...this.result.scores, [nodeId]: score}};
    } catch {
      // Nothing was saved; the score value on screen stays as it was.
    }
  }

  render() {
    const data = toRecordDetailData(this.result, this.state, messages(), {
      basePath: this.basePath,
      id: this.params?.id ?? '',
      error: this.loadError,
      lookupError: this.lookupError
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-record-detail-template
      .data=${data}
      @dbp-record-detail:view-change=${(event) => this.setUrlState({view: event.detail.view}, {replace: true})}
      @dbp-record-detail:node-select=${(event) => this.setUrlState({node: event.detail.id}, {replace: true})}
      @dbp-record-detail:lookup=${(event) => this._lookup(event.detail.value)}
      @dbp-record-detail:score-save=${(event) => this._saveScore(event.detail.id, event.detail.score)}
    ></x-2350307-dashboar-dashboard-boilerplate-record-detail-template>`;
  }
}
