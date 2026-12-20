import {html} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import {navigate} from '@servicenow/aiux/aiux-client';
import '../../../components/templates/record-detail-template/record-detail-template.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../../shared/dashboard-page.js';
import {getConversation, saveScore} from '../../../data/conversations-service.js';
import {messages} from './messages.js';
import {DEFAULT_VIEW, VIEWS, graphTurnOf, selectedNodeId, toRecordDetailData, urlTurnOf} from './view-model.js';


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
    // The graph's turn filter, by the label number: `1` is "Turn 1", `outside` the turn-less nodes; '' is all turns.
    // A value the trace does not have is not a turn: it normalises to '' (all turns), so it is never written back.
    turn: {type: 'string', default: '', normalize: (value) => urlTurnOf(graphTurnOf(value))},
    // `node` is a free string; canonicalState drops an id the loaded trace does not have before the next push.
    node: {type: 'string', default: ''}
  };

  // The conversation does not change with view, turn or node, so none of them reloads the record.
  static dataKeys = [];

  // A node the loaded conversation does not have (or no conversation at all) reads as no node.
  static canonicalState(state, result) {
    const nodes = result?.trace?.nodes ?? [];
    return nodes.some((node) => node.id === state.node) ? state : {...state, node: ''};
  }

  // The message of a failed ID lookup, shown as the ID field's inline error until the next URL change.
  @state() lookupError = '';

  // The answer to the last score save, shown under the score form until the next URL change or score change.
  @state() scoreStatus = null;

  static title() {
    return messages().title;
  }

  static async loadResult(_state, {params}) {
    return getConversation(params?.id ?? '');
  }

  // Any URL change clears the lookup message: the page is showing a state the lookup no longer describes.
  setUrlState(patch, options) {
    this.lookupError = '';
    this.scoreStatus = null;
    return super.setUrlState(patch, options);
  }

  // A presentation change (view, turn, node) writes the URL with a replace entry and never reloads the record.
  // Choosing the value already in the URL is a no-op: no entry, no reload.
  _setPresentation(patch) {
    if (Object.entries(patch).every(([key, value]) => this.state[key] === value)) return undefined;
    return this.setUrlState(patch, {replace: true});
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

  // A saved score answers with the saved value and a status. A rejected save leaves the saved value on screen and
  // shows the error under the form; the template keeps its draft, so the next save may retry.
  async _saveScore(nodeId, score) {
    if (!this.result) return;
    const conversationId = this.result.id;
    // An earlier answer is stale once a new save starts: it clears until this save answers.
    this.scoreStatus = null;
    // The answer is shown only while the user is still on the node the save was made for.
    const onSavedNode = () => selectedNodeId(this.result, this.state.node) === nodeId;
    try {
      await saveScore(conversationId, nodeId, score);
    } catch {
      // The user may have moved to another record while the save ran: only the record it saved for gets the status.
      if (this.result?.id === conversationId && onSavedNode()) {
        this.scoreStatus = {state: 'error', message: messages().scoreSaveError};
      }
      return;
    }
    // The user may have moved to another record while the save ran: only the record it saved for is updated.
    if (this.result?.id !== conversationId) return;
    this.result = {...this.result, scores: {...this.result.scores, [nodeId]: score}};
    if (onSavedNode()) this.scoreStatus = {state: 'saved', message: messages().scoreSaved};
  }

  render() {
    const data = toRecordDetailData(this.result, this.state, messages(), {
      basePath: this.basePath,
      id: this.params?.id ?? '',
      error: this.loadError,
      lookupError: this.lookupError,
      scoreStatus: this.scoreStatus
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-record-detail-template
      .data=${data}
      @dbp-record-detail:view-change=${(event) => this._setPresentation({view: event.detail.view})}
      @dbp-record-detail:node-select=${(event) => this._setPresentation({node: event.detail.id})}
      @dbp-record-detail:turn-change=${(event) => this._setPresentation({turn: urlTurnOf(event.detail.turn)})}
      @dbp-record-detail:lookup=${(event) => this._lookup(event.detail.value)}
      @dbp-record-detail:score-save=${(event) => this._saveScore(event.detail.id, event.detail.score)}
      @dbp-record-detail:retry=${() => this.reload()}
    ></x-2350307-dashboar-dashboard-boilerplate-record-detail-template>`;
  }
}
