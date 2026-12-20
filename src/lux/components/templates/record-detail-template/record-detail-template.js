import {css, html, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '@servicenow/aiux/aiux-components-alert';
import '@servicenow/aiux/aiux-components-tabs';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';
import '../../molecules/breadcrumbs/breadcrumbs.js';
import '../../molecules/id-lookup/id-lookup.js';
import '../../molecules/search-field/search-field.js';
import '../../molecules/select-field/select-field.js';
import '../../molecules/view-state/view-state.js';
import '../../organisms/execution-graph/execution-graph.js';
import '../../organisms/node-inspector/node-inspector.js';
import '../../organisms/record-summary/record-summary.js';
import '../../organisms/trace-tree/trace-tree.js';
import '../../organisms/turn-card/turn-card.js';
import '../../organisms/waterfall-chart/waterfall-chart.js';

/**
 * Data for the Record detail template (one `data` object from the page).
 *
 * @typedef {Object} RecordDetailData
 * @property {{label: string, href?: string}[]} breadcrumbs Trail; the last item is the current page.
 * @property {{label: string, href: string}} back Back link to the results.
 * @property {string} traceId Conversation id shown in the lookup.
 * @property {{error: string}|null} lookup A failed ID lookup: the message shows inline under the ID field
 *   (the field's error). null hides it. The page clears it on the next URL change.
 * @property {{state: string, stateMessage: string, stateHeading?: string, heading: string, meta: string,
 *   copyValue: string, copyLabel: string, chips: {tone: string, label: string}[], stats: Object[]}} summary
 *   Record header section. `stateHeading` titles a section state (for example "Conversation not found"); empty
 *   uses the view state's default heading. An empty summary with a heading renders it as the page's h1, and an
 *   empty or error summary hides the alert, the trace tabs and the panels.
 * @property {{message: string}|null} alert Warning shown above the tabs (the failed-tool warning); null hides it.
 * @property {'turns'|'tree'|'waterfall'|'graph'} view Selected tab. A new value from the page replaces the local
 *   choice; the same value re-sent on a reload leaves the user's choice alone.
 * @property {string} turn Graph turn filter: 'all' (default), a trace turn value ('0', '1') or 'outside'. Same
 *   replace rule as `view`. The user's change emits dbp-record-detail:turn-change {turn}, only on change.
 * @property {string} selectedId Selected node, shared by the tree, waterfall and graph views. A new value from the
 *   page (`trace.selectedId`, else this) replaces the local choice, and the score draft is dropped.
 * @property {{state: string, stateMessage: string, stateHeading?: string, items: Object[]}} turns Session turns section.
 * @property {{state: string, stateMessage: string, stateHeading?: string, nodes: Object[], edges: {from: string, to: string}[],
 *   turns: {value: string, label: string, n?: number}[], span: number, inspectors: Object<string, Object>}} trace
 *   Execution trace section (tree, waterfall, graph). `inspectors` maps a node id to its node-inspector object.
 *   `captions.trace` is the board's cost caption above the tree; trace-tree hides its own idle total (`hide-total`).
 *   `trace.turns` options carry `n`, the session turn number they filter to ("View in graph" looks it up there).
 * @property {{title: string, label: string, value: string, options: {value: string, label: string}[],
 *   status?: {state: 'idle'|'saved'|'error', message?: string}}} score
 *   Human score form. `value` is the saved score. Save emits dbp-record-detail:score-save {id, score}, with the
 *   selected node id, and is disabled until the chosen value differs from `value`. `status` is the page's answer
 *   to a save: 'saved' shows its message in a polite status, 'error' shows its message in an alert under the form.
 *   A change of the score or the node hides the status until the next save or a new status from the page.
 *
 * Events: dbp-record-detail:view-change {view}, dbp-record-detail:node-select {id},
 * dbp-record-detail:turn-change {turn}, dbp-record-detail:lookup {value},
 * dbp-record-detail:score-save {id, score}, dbp-record-detail:retry {} (a load error's Retry, from the summary
 * or a section's view-state action).
 */

// Tab labels are component-owned text, so they are translated at render time.
function tabs() {
  return [
    {id: 'turns', label: i18n.getMessage('Session turns'), iconStart: 'comment'},
    {id: 'tree', label: i18n.getMessage('Execution tree'), iconStart: 'list'},
    {id: 'waterfall', label: i18n.getMessage('Waterfall'), iconStart: 'timeline'},
    {id: 'graph', label: i18n.getMessage('Graph'), iconStart: 'tree-flow'}
  ];
}

// A section that is not ready shows its view state in place of its content. A section that names a heading for
// its empty state (not found) shows that heading as a real h2 with its message: the packaged empty state has no
// heading role. Error and other states keep the view state; its action (Retry) calls onRetry.
function gate(stateName, message, content, heading, onRetry) {
  if (!stateName || stateName === 'ready') return content;
  if (stateName === 'empty' && heading) {
    return html`<div class="section-state">
      <h2>${heading}</h2>
      ${message ? html`<p>${message}</p>` : nothing}
    </div>`;
  }
  return html`<x-2350307-dashboar-dashboard-boilerplate-view-state
    state=${stateName}
    heading=${heading ?? ''}
    body=${message ?? ''}
    @dbp-view-state:action=${() => onRetry?.()}
  ></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
}

/**
 * Record detail page: breadcrumbs, back link, trace lookup, record summary, a
 * warning alert and four trace views (session turns, execution tree, waterfall,
 * graph). Owns the active view, the selected node (shared by the tree, waterfall
 * and graph), the inspector view, the find text, the graph turn filter and the
 * human score draft. It re-emits the organism events as dbp-record-detail:* events.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-record-detail-template')
export default class RecordDetailTemplate extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Record detail page data: header, turns, trace and score')})
  data = {};

  @state() _view = null;

  @state() _selectedId = null;

  @state() _inspector = 'preview';

  @state() _turnFilter = null;

  @state() _find = '';

  @state() _score = null;

  // Hides the page's score status after the user changes the draft or the node, until a new save or status.
  @state() _scoreStatusHidden = false;

  // The node the score draft was picked on (not rendered, so not a state).
  _draftNode = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      background: var(--color-base-200);
      color: var(--color-text-primary);
    }
    /* The frame is the size container; it is as wide as the host, so the breakpoints are unchanged.
       The fallback keeps a shrink-to-fit parent off 0px. */
    .frame {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    .page {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 24px;
      min-width: 0;
      box-sizing: border-box;
      background: var(--color-base-200);
    }
    .topline {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
    }
    /* Breadcrumbs take the free width of the row; the back link keeps its size. */
    .topline > x-2350307-dashboar-dashboard-boilerplate-breadcrumbs {
      flex: 1 1 280px;
      min-width: 0;
    }
    .back {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 24px;
      padding: 4px 12px;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-field, 8px);
      background: var(--color-base-100);
      color: var(--color-text-primary);
      font-size: 13px;
      text-decoration: none;
    }
    .back:focus-visible,
    .score-save:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .split {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      align-items: start;
      min-width: 0;
    }
    .panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 16px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
      background: var(--color-base-100);
    }
    .caption {
      margin: 0;
      font-size: 12px;
      color: var(--color-text-secondary);
    }
    .find {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .find x-2350307-dashboar-dashboard-boilerplate-search-field {
      flex: 1 1 180px;
      min-width: 0;
    }
    .score {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 12px;
      border-top: 1px solid var(--color-border-subtle);
    }
    .score h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }
    .score-row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 8px;
    }
    .score-row x-2350307-dashboar-dashboard-boilerplate-select-field {
      flex: 1 1 160px;
      min-width: 0;
    }
    .section-state {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
    }
    .section-state h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    /* The not-found heading is the page's h1, in the record summary's place. Same size as the summary title. */
    .section-state h1 {
      margin: 0;
      font-size: 24px;
      line-height: 30px;
      font-weight: 650;
      letter-spacing: -0.02em;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .retry {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 28px;
      margin: 0;
      padding: 4px 10px;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-field, 8px);
      background: var(--color-surface-subtle, transparent);
      color: var(--color-text-primary);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    .retry:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Touch target: 44px below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      .retry {
        min-height: 44px;
      }
    }
    .section-state p {
      margin: 0;
      font-size: 13px;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .score-note,
    .score-error {
      margin: 0;
      font-size: 13px;
      overflow-wrap: anywhere;
    }
    .score-note {
      color: var(--color-text-secondary);
    }
    .score-error {
      color: var(--color-error);
    }
    @media (forced-colors: active) {
      .score-error {
        color: CanvasText;
      }
    }
    @container (min-width: 64rem) {
      .split {
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      }
    }
    @media (max-width: 39.99rem) {
      .page {
        padding: 16px;
      }
      .back {
        min-height: 44px;
        padding: 10px 14px;
      }
      .score-save {
        min-height: 44px;
      }
    }
  `;

  _d() {
    return this.data ?? {};
  }

  _currentView() {
    return this._view ?? this._d().view ?? 'turns';
  }

  _currentSelected() {
    return this._selectedId ?? this._d().trace?.selectedId ?? this._d().selectedId ?? '';
  }

  _onTab(event) {
    const view = event.detail.id;
    if (view === this._currentView()) return;
    this._view = view;
    emit(this, 'dbp-record-detail:view-change', {view});
  }

  _currentTurn() {
    return this._turnFilter ?? this._d().turn ?? 'all';
  }

  // The user's graph turn choice: emitted only when it changes.
  _setTurn(turn) {
    if (turn === this._currentTurn()) return;
    this._turnFilter = turn;
    emit(this, 'dbp-record-detail:turn-change', {turn});
  }

  _onNodeSelect(id) {
    this._selectedId = id;
    emit(this, 'dbp-record-detail:node-select', {id});
  }

  // The page's selected node: trace.selectedId, else selectedId.
  _pageSelected(data) {
    return data?.trace?.selectedId ?? data?.selectedId ?? null;
  }

  // A new value from the page replaces the local choice (view and selected node); the same value re-sent on a
  // reload leaves the user's choice alone. The score draft belongs to the node it was picked on. A change of the
  // selected node, from a node-select event or from the host's data, drops the draft so Save cannot write it to
  // another node.
  willUpdate(changed) {
    super.willUpdate?.(changed);
    if (changed.has('data')) {
      const previous = changed.get('data') ?? {};
      if ((previous.view ?? null) !== (this.data?.view ?? null)) this._view = this.data?.view ?? null;
      if ((previous.turn ?? 'all') !== (this.data?.turn ?? 'all')) this._turnFilter = this.data?.turn ?? 'all';
      if (this._pageSelected(previous) !== this._pageSelected(this.data)) {
        this._selectedId = this._pageSelected(this.data);
      }
      // The page answers each save with a new status object, so a new object (identity, not value) is a new answer
      // and shows again. The same object re-sent on a reload keeps a hidden status hidden.
      if (previous.score?.status !== this.data?.score?.status) {
        this._scoreStatusHidden = false;
      }
    }
    const selected = this._currentSelected();
    if (selected !== this._draftNode) {
      // The first pass only records the node: a status present on first render must stay visible.
      if (this._draftNode !== null) this._scoreStatusHidden = true;
      this._draftNode = selected;
      this._score = null;
    }
  }

  _onLookup(event) {
    emit(this, 'dbp-record-detail:lookup', {value: event.detail.value});
  }

  // "View in graph" on a turn opens the graph filtered to that turn (turn values are 0-based).
  _onViewGraph(event) {
    const option = this._d().trace?.turns?.find((turn) => turn.n === event.detail.n);
    this._setTurn(option?.value ?? 'all');
    this._view = 'graph';
    emit(this, 'dbp-record-detail:view-change', {view: 'graph'});
  }

  // A save hides the previous answer: the page's answer to this save is the next status to show.
  _onScoreSave() {
    this._scoreStatusHidden = true;
    emit(this, 'dbp-record-detail:score-save', {id: this._currentSelected(), score: this._currentScore()});
  }

  // The page's answer to a save. 'saved' is a polite status (the region is always present, so the text is
  // announced); 'error' is an alert inserted under the form.
  _renderScoreStatus(status) {
    const shown = status && !this._scoreStatusHidden ? status : null;
    const saved = shown?.state === 'saved' ? (shown.message ?? '') : '';
    const error = shown?.state === 'error' ? (shown.message ?? '') : '';
    return html`<p class="score-note" role="status">${saved}</p>
      ${error ? html`<p class="score-error" role="alert">${error}</p>` : nothing}`;
  }

  _currentScore() {
    return this._score ?? this._d().score?.value ?? '';
  }

  _inspectorNode(trace) {
    return trace?.inspectors?.[this._currentSelected()] ?? null;
  }

  _onRetry() {
    emit(this, 'dbp-record-detail:retry', {});
  }

  // The summary's Retry was pressed and its result is not in yet. When the record arrives, the record heading takes
  // focus, because the Retry button is removed by then; a failed retry keeps the button (and its focus).
  _retryPending = false;

  _onSummaryRetry() {
    this._retryPending = true;
    this._onRetry();
  }

  updated(changed) {
    super.updated?.(changed);
    if (!this._retryPending || this._d().summary?.state === 'error') return;
    this._retryPending = false;
    this._focusHeading();
  }

  // The record's h1 lives in the record summary's shadow root, so it is reached through that component. The h1 is
  // made focusable from here (tabindex -1, programmatic focus only); the empty state's own h1 is in this root.
  async _focusHeading() {
    const summary = this.renderRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-record-summary');
    let heading = null;
    if (summary) {
      await summary.updateComplete;
      heading = summary.renderRoot?.querySelector('h1') ?? null;
    } else {
      heading = this.renderRoot.querySelector('.section-state h1');
    }
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  }

  _renderSummary(d) {
    const summary = d.summary ?? {};
    // No record: the heading is the page's h1 (the record summary, which normally holds it, is not rendered).
    if (summary.state === 'empty' && summary.stateHeading) {
      return html`<div class="section-state">
        <h1>${summary.stateHeading}</h1>
        ${summary.stateMessage ? html`<p>${summary.stateMessage}</p>` : nothing}
      </div>`;
    }
    // A failed load: the same h1 position, the message and a Retry that reloads the record. The page's view state
    // is not used here, because its alert would repeat the heading.
    if (summary.state === 'error') {
      return html`<div class="section-state">
        <h1>${summary.stateHeading ?? ''}</h1>
        ${summary.stateMessage ? html`<p>${summary.stateMessage}</p>` : nothing}
        <button type="button" class="retry" @click=${() => this._onSummaryRetry()}>
          ${icon({name: 'arrow-clockwise', size: 'sm'})}<span>${i18n.getMessage('Retry')}</span>
        </button>
      </div>`;
    }
    return gate(
      summary.state,
      summary.stateMessage,
      html`<x-2350307-dashboar-dashboard-boilerplate-record-summary
        heading=${summary.heading ?? ''}
        meta=${summary.meta ?? ''}
        copy-value=${summary.copyValue ?? ''}
        copy-label=${summary.copyLabel ?? ''}
        .chips=${summary.chips ?? []}
        .stats=${summary.stats ?? []}
      ></x-2350307-dashboar-dashboard-boilerplate-record-summary>`,
      summary.stateHeading,
      () => this._onRetry()
    );
  }

  _renderTurns(d) {
    const turns = d.turns ?? {};
    return gate(
      turns.state,
      turns.stateMessage,
      html`<div class="stack">
        ${(turns.items ?? []).map(
          (turn) => html`<x-2350307-dashboar-dashboard-boilerplate-turn-card
            .turn=${turn}
            @dbp-turn-card:view-graph=${(event) => this._onViewGraph(event)}
          ></x-2350307-dashboar-dashboard-boilerplate-turn-card>`
        )}
      </div>`,
      turns.stateHeading,
      () => this._onRetry()
    );
  }

  _renderTree(trace, selected) {
    return html`<div class="split" data-layout="split">
      <div class="panel">
        <div class="find">
          <x-2350307-dashboar-dashboard-boilerplate-search-field
            label=${i18n.getMessage('Find execution')}
            placeholder=${i18n.getMessage('Find execution')}
            .value=${this._find}
            @dbp-search-field:input=${(event) => {
              this._find = event.detail.value;
            }}
          ></x-2350307-dashboar-dashboard-boilerplate-search-field>
        </div>
        <p class="caption">${trace.captions?.trace ?? ''}</p>
        <x-2350307-dashboar-dashboard-boilerplate-trace-tree
          .nodes=${trace.nodes ?? []}
          selected-id=${selected}
          filter=${this._find}
          hide-total
          label=${i18n.getMessage('Execution tree')}
          @dbp-trace-tree:select=${(event) => this._onNodeSelect(event.detail.id)}
        ></x-2350307-dashboar-dashboard-boilerplate-trace-tree>
      </div>
      <div class="panel">
        <x-2350307-dashboar-dashboard-boilerplate-node-inspector
          .node=${this._inspectorNode(trace)}
          .view=${this._inspector}
          @dbp-node-inspector:view-change=${(event) => {
            this._inspector = event.detail.view;
          }}
        ></x-2350307-dashboar-dashboard-boilerplate-node-inspector>
      </div>
    </div>`;
  }

  _renderWaterfall(trace, selected) {
    return html`<div class="panel">
      <x-2350307-dashboar-dashboard-boilerplate-waterfall-chart
        .nodes=${trace.nodes ?? []}
        .span=${trace.span ?? null}
        .ticks=${4}
        selected-id=${selected}
        label=${i18n.getMessage('Execution timeline')}
        @dbp-waterfall-chart:select=${(event) => this._onNodeSelect(event.detail.id)}
      ></x-2350307-dashboar-dashboard-boilerplate-waterfall-chart>
    </div>`;
  }

  _renderGraph(d, trace, selected) {
    const score = d.score ?? {};
    return html`<div class="split" data-layout="split">
      <div class="panel">
        <x-2350307-dashboar-dashboard-boilerplate-execution-graph
          .nodes=${trace.nodes ?? []}
          .edges=${trace.edges ?? []}
          .turns=${trace.turns ?? []}
          turn-filter=${this._currentTurn()}
          selected-id=${selected}
          label=${i18n.getMessage('Execution graph')}
          @dbp-execution-graph:select=${(event) => this._onNodeSelect(event.detail.id)}
          @dbp-execution-graph:turn-change=${(event) => this._setTurn(event.detail.value)}
        ></x-2350307-dashboar-dashboard-boilerplate-execution-graph>
      </div>
      <div class="panel">
        <x-2350307-dashboar-dashboard-boilerplate-node-inspector
          .node=${this._inspectorNode(trace)}
          .view=${this._inspector}
          @dbp-node-inspector:view-change=${(event) => {
            this._inspector = event.detail.view;
          }}
        ></x-2350307-dashboar-dashboard-boilerplate-node-inspector>
        <div class="score">
          <h3>${score.title ?? ''}</h3>
          <div class="score-row">
            <x-2350307-dashboar-dashboard-boilerplate-select-field
              name="score"
              label=${score.label ?? ''}
              .options=${score.options ?? []}
              value=${this._currentScore()}
              @dbp-select-field:change=${(event) => {
                this._score = event.detail.value;
                this._scoreStatusHidden = true;
              }}
            ></x-2350307-dashboar-dashboard-boilerplate-select-field>
            <button
              type="button"
              class="aiux-btn aiux-btn-sm aiux-btn-primary score-save"
              ?disabled=${this._currentScore() === (score.value ?? '')}
              @click=${() => this._onScoreSave()}
            >${i18n.getMessage('Save score')}</button>
          </div>
          ${this._renderScoreStatus(score.status)}
        </div>
      </div>
    </div>`;
  }

  // The active tab's panel: a tabpanel named after its tab, as the tab group has no panels of its own.
  _renderPanel(d) {
    const view = this._currentView();
    const trace = d.trace ?? {};
    const selected = this._currentSelected();
    const label = tabs().find((tab) => tab.id === view)?.label ?? '';
    let body;
    if (view === 'turns') {
      body = this._renderTurns(d);
    } else {
      const content =
        view === 'tree'
          ? this._renderTree(trace, selected)
          : view === 'waterfall'
            ? this._renderWaterfall(trace, selected)
            : this._renderGraph(d, trace, selected);
      body = gate(trace.state, trace.stateMessage, content, trace.stateHeading, () => this._onRetry());
    }
    return html`<div role="tabpanel" aria-label=${label}>${body}</div>`;
  }

  render() {
    const d = this._d();
    const back = d.back ?? {};
    const backHref = safeHref(back.href);
    // The trace tabs and panels show only for a record; a not-found or failed load shows the summary state alone.
    const hasRecord = !['empty', 'error'].includes(d.summary?.state);
    return html`
      <div class="frame">
        <div class="page">
          <div class="topline">
            <x-2350307-dashboar-dashboard-boilerplate-breadcrumbs
              .items=${d.breadcrumbs ?? []}
              label=${i18n.getMessage('Breadcrumb')}
            ></x-2350307-dashboar-dashboard-boilerplate-breadcrumbs>
            ${backHref
              ? html`<a class="back" href=${backHref}
                  >${icon({name: 'arrow-left', size: 16})}${back.label ?? ''}</a
                >`
              : nothing}
          </div>
          <x-2350307-dashboar-dashboard-boilerplate-id-lookup
            label=${i18n.getMessage('Conversation ID')}
            value=${d.traceId ?? ''}
            error=${d.lookup?.error ?? ''}
            @dbp-id-lookup:submit=${(event) => this._onLookup(event)}
          ></x-2350307-dashboar-dashboard-boilerplate-id-lookup>
          ${this._renderSummary(d)}
          ${hasRecord
            ? html`${d.alert
                ? html`<aiux-alert-message type="warning" message=${d.alert.message ?? ''}></aiux-alert-message>`
                : nothing}
              <aiux-tab-group
                tablist-label=${i18n.getMessage('Trace views')}
                variant="bordered"
                .tabs=${tabs()}
                .activeTab=${this._currentView()}
                @aiux-tab-group:tab-change=${(event) => this._onTab(event)}
              ></aiux-tab-group>
              ${this._renderPanel(d)}`
            : nothing}
        </div>
      </div>
    `;
  }
}
