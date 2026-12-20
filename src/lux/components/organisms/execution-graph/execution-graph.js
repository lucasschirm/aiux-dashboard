import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-coe-node-map';
import {extensions} from '@servicenow/aiux/aiux-components-coe-node-map';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import {datavizTokens} from '../../shared/dataviz.js';
import '../../atoms/toggle-pill/toggle-pill.js';
import '../../molecules/view-state/view-state.js';

const CARD_TAG = 'x-2350307-dashboar-dashboard-boilerplate-execution-node';
const PILL_TAG = 'x-2350307-dashboar-dashboard-boilerplate-toggle-pill';
// Animation frames with no zoom-change before the initial framing runs (the map's fit is 800 ms).
const QUIET_FRAMES = 12;
/**
 * Overlay card drawn by aiux-node-map for each execution (board C15 node: kind
 * line over label, 190×40). The map sets the properties from componentProps.
 * Dimming, the failed path and the pressed state are plain properties, so a turn
 * change or a selection changes the card in place without relayout.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-execution-node')
export class ExecutionNode extends AIUXElement {
  @property({type: String}) kind = '';
  @property({type: String}) label = '';
  @property({type: Boolean}) failed = false;
  @property({type: Boolean}) pressed = false;
  @property({type: Boolean}) dimmed = false;
  @property({type: Boolean}) path = false;
  @property({type: Boolean}) group = false;

  static styles = [
    datavizTokens,
    css`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
    .card {
      box-sizing: border-box;
      height: 100%;
      padding: 4px 8px;
      border-radius: 8px;
      border: 1px solid var(--color-border-default);
      background: var(--color-base-100);
      color: var(--color-text-primary);
      font-size: 11px;
      line-height: 14px;
      overflow: hidden;
    }
    /* Failed path: a critical border, 2px wide. */
    .card.path {
      border: 2px solid var(--dbp-status-critical);
    }
    /* Groups (board: GROUP rows) carry a dashed border. */
    .card.group {
      border-style: dashed;
    }
    .card.pressed {
      box-shadow: 0 0 0 2px var(--color-primary);
    }
    /* Dimmed cards mute their text without opacity, which fails the contrast minimum. */
    .card.dimmed .kind,
    .card.dimmed .name {
      color: var(--color-text-tertiary);
    }
    .kind {
      display: block;
      font-size: 9.5px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .failed {
      color: var(--color-error);
      font-weight: 600;
    }
    .name {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    @media (forced-colors: active) {
      .card {
        forced-color-adjust: none;
        background: Canvas;
        color: CanvasText;
        border-color: CanvasText;
      }
      .card .kind,
      .card .name,
      .card .failed {
        color: inherit;
      }
      .card.path {
        border-width: 2px;
      }
      /* Dimmed is dotted; a group is dashed. Both stay distinct from a plain card. */
      .card.dimmed {
        border-style: dotted;
      }
      .card.pressed {
        forced-color-adjust: none;
        box-shadow: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
        outline: 2px solid Highlight;
      }
      .card.pressed .kind,
      .card.pressed .name,
      .card.pressed .failed {
        color: SelectedItemText;
      }
    }
  `];

  render() {
    return html`<div
      class=${classMap({
        card: true,
        path: this.path,
        pressed: this.pressed,
        dimmed: this.dimmed,
        group: this.group
      })}
      title=${this.label || nothing}
    >
      <span class="kind">${this.kind}${this.failed ? html` <span class="failed">${i18n.getMessage('Failed')}</span>` : nothing}</span>
      <span class="name">${this.label}</span>
    </div>`;
  }
}

// Lit alone would miss the trace turn rule: nodes with turn -1 are always lit.
function isLit(node, turnFilter) {
  if (turnFilter === 'all' || node.turn === -1 || node.turn === undefined) return true;
  return String(node.turn) === turnFilter;
}

// Edges arrive as {from, to} (the plan shape); {source, target} is accepted too.
function endsOf(edge) {
  return [edge.from ?? edge.source, edge.to ?? edge.target];
}

// The failed path: every failed node and all of its ancestors, found by walking the edges backwards.
function failedPath(nodes, edges) {
  const parents = new Map();
  for (const edge of edges) {
    const [from, to] = endsOf(edge);
    parents.set(to, [...(parents.get(to) ?? []), from]);
  }
  const path = new Set();
  const stack = nodes.filter((node) => node.status === 'error').map((node) => node.id);
  while (stack.length > 0) {
    const id = stack.pop();
    if (path.has(id)) continue;
    path.add(id);
    stack.push(...(parents.get(id) ?? []));
  }
  return path;
}

/**
 * Execution graph of one trace: the packaged aiux-node-map (pan, zoom, keyboard
 * selection, toolbar and minimap) with a DOM overlay card per node. Failed nodes
 * and their ancestors form the failed path. The turn filter is an APG radio group:
 * the checked turn is the tab stop and arrow keys move and select. The selected
 * node is pressed.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-execution-graph')
export default class ExecutionGraph extends AIUXElement {
  static styles = css`
    :host {
      display: block;
      max-width: 100%;
    }

    .column {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }

    .heading {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.3;
      color: var(--color-base-content);
    }

    .turns {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .caption {
      margin: 0;
      font-size: 12px;
      line-height: 1.4;
      color: var(--color-text-tertiary);
    }

    aiux-node-map {
      display: block;
      min-width: 0;
    }
  `;

  @property({type: Array, description: i18n.getMessage('Nodes as {id, kind, label, status, turn} objects')})
  nodes = [];

  @property({type: Array, description: i18n.getMessage('Edges as {from, to} objects (parent to child)')})
  edges = [];

  @property({type: String, attribute: 'selected-id', description: i18n.getMessage('Id of the selected node')})
  selectedId = '';

  @property({type: String, attribute: 'turn-filter', description: i18n.getMessage('Turn value to light: all, or a turn value from turns')})
  turnFilter = 'all';

  @property({type: Array, description: i18n.getMessage('Turn filter options as {value, label} objects')})
  turns = [];

  @property({type: String, description: i18n.getMessage('Visible heading and accessible name of the graph')})
  label = '';

  // The map fits the whole graph on load and after every relayout, which draws the cards
  // too small to read. The graph then settles at 100% and pans to a node instead. Framing
  // waits for the map's first zoom-change (proof that it has initialised), not for a timer.
  _settling = false;
  _frameKey = '';
  _quietFrames = 0;
  _quietLoop = false;
  _safetyTimer = 0;
  _framed = Promise.resolve();
  _resolveFramed = () => {};
  // Incremented per framing cycle; an older cycle still awaiting a pan must not end a newer one.
  _run = 0;
  _card = null;

  updated(changed) {
    let framing = false;
    // Only a change of structure relayouts the map. A data refresh with the same ids keeps the user's pan.
    if (changed.has('nodes') || changed.has('edges')) {
      const key = this._structureKey();
      if (key !== this._frameKey) {
        this._frameKey = key;
        this._beginFraming();
        framing = true;
      }
    }
    // Framing already targets selectedId, so an explicit pan is needed only when no framing started.
    if (changed.has('selectedId') && this.selectedId && !framing) {
      const id = this.selectedId;
      this._framed.then(() => {
        if (this.selectedId === id) this._panTo(id);
      });
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._endFraming();
  }

  // Update callers (and the visual harness) also wait until the viewport is framed.
  async getUpdateComplete() {
    const result = await super.getUpdateComplete();
    await this._framed;
    return result;
  }

  // A new dataset starts a framing cycle. With no nodes there is nothing to frame.
  // Node ids and parent-to-child edge pairs, order-independent: the map relayouts only when this changes.
  _structureKey() {
    const ids = this._nodes().map((node) => node.id).sort().join('|');
    const pairs = this._edges().map((edge) => `${edge.from}>${edge.to}`).sort().join('|');
    return `${ids}#${pairs}`;
  }

  _beginFraming() {
    this._endFraming();
    this._run += 1;
    this._card = null;
    if (this._nodes().length === 0) return;
    this._settling = true;
    this._quietFrames = 0;
    this._framed = new Promise((resolve) => {
      this._resolveFramed = resolve;
    });
    // Safety: if the map never reports a zoom change, frame anyway so updates never hang.
    this._safetyTimer = setTimeout(() => this._frameViewport(), 8000);
  }

  _endFraming() {
    clearTimeout(this._safetyTimer);
    this._settling = false;
    this._resolveFramed();
  }

  // The map's fit animates over many frames, and each frame fires zoom-change. Framing runs
  // after a run of animation frames with no zoom-change. Counting frames rather than
  // milliseconds keeps the quiet period valid on slow frames, where the animation is still running.
  _onZoom() {
    if (!this._settling) return;
    this._quietFrames = 0;
    if (!this._quietLoop) {
      this._quietLoop = true;
      requestAnimationFrame(this._quietTick);
    }
  }

  _quietTick = () => {
    if (!this._settling) {
      this._quietLoop = false;
      return;
    }
    this._quietFrames += 1;
    if (this._quietFrames >= QUIET_FRAMES) {
      this._quietLoop = false;
      this._frameViewport();
      return;
    }
    requestAnimationFrame(this._quietTick);
  };

  // Raw zoom 1 (100%, not the fit level), centred on the selected node, else the first failed node, else the first node.
  async _frameViewport() {
    const run = this._run;
    clearTimeout(this._safetyTimer);
    this._settling = false;
    const map = this.renderRoot.querySelector('aiux-node-map');
    if (map && typeof map.resetZoom === 'function') {
      const nodes = this._nodes();
      const target = this.selectedId || nodes.find((node) => node.status === 'error')?.id || nodes[0]?.id;
      map.resetZoom();
      if (target) await this._pan(map, target, () => run === this._run);
    }
    // A newer cycle started while this one was panning: leave its timer, state and promise alone.
    if (run === this._run) this._endFraming();
  }

  // Selecting a node pans to it at the current zoom, once any movement in progress has ended.
  async _panTo(id) {
    const map = this.renderRoot.querySelector('aiux-node-map');
    if (map) await this._pan(map, id);
  }

  // focusElementId only pans on a change, and a value present at first render is ignored.
  // Wait for the view to be still, clear the value, wait a frame, set it so the same node can be
  // panned to again, then wait for the pan to finish. The map has no pan-end event, so this polls.
  async _pan(map, id, current = () => true) {
    await this._whenStill();
    if (!current()) return;
    map.focusElementId = '';
    await new Promise((resolve) => requestAnimationFrame(resolve));
    if (!current()) return;
    map.focusElementId = id;
    await this._whenStill();
  }

  // Resolves after 12 consecutive frames in which the first card moves less than 0.5px, capped at ~3s.
  // A timer backs up the frame loop, so a hidden tab (no animation frames) still resolves.
  _whenStill(maxMs = 3000) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, maxMs);
      const started = performance.now();
      let previous = null;
      let quiet = 0;
      const tick = () => {
        if (done) return;
        const card = this.isConnected ? this._firstCard() : null;
        if (!card) {
          finish();
          return;
        }
        const rect = card.getBoundingClientRect();
        if (previous && Math.hypot(rect.left - previous.left, rect.top - previous.top) < 0.5) {
          quiet += 1;
        } else {
          quiet = 0;
        }
        previous = {left: rect.left, top: rect.top};
        if (quiet >= 12 || performance.now() - started > maxMs) {
          finish();
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // The first overlay card inside the map's shadow tree, or null before the map has drawn one.
  _firstCard() {
    if (this._card?.isConnected) return this._card;
    const map = this.renderRoot.querySelector('aiux-node-map');
    if (!map?.shadowRoot) return null;
    const visit = (root) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.tagName.toLowerCase() === CARD_TAG) return el;
        if (el.shadowRoot) {
          const found = visit(el.shadowRoot);
          if (found) return found;
        }
      }
      return null;
    };
    this._card = visit(map.shadowRoot);
    return this._card;
  }

  _nodes() {
    return Array.isArray(this.nodes) ? this.nodes : [];
  }

  _edges() {
    const ids = new Set(this._nodes().map((node) => node.id));
    return (Array.isArray(this.edges) ? this.edges : [])
      .map((edge) => {
        const [from, to] = endsOf(edge);
        return {from, to};
      })
      .filter(({from, to}) => ids.has(from) && ids.has(to));
  }

  _turns() {
    return Array.isArray(this.turns) ? this.turns : [];
  }

  _turnPills() {
    return [...this.renderRoot.querySelectorAll(PILL_TAG)];
  }

  _mapNodes(path) {
    return this._nodes().map((node) => ({
      id: node.id,
      label: node.label,
      componentSize: {width: 190, height: 40},
      componentProps: {
        kind: node.kind,
        label: node.label,
        failed: node.status === 'error',
        path: path.has(node.id),
        group: node.kind === 'GROUP',
        pressed: node.id === this.selectedId,
        dimmed: !isLit(node, this.turnFilter)
      }
    }));
  }

  _mapEdges(path) {
    const lit = new Map(this._nodes().map((node) => [node.id, isLit(node, this.turnFilter)]));
    return this._edges().map(({from, to}) => {
      const onPath = path.has(from) && path.has(to);
      return {
        id: `${from}-${to}`,
        source: from,
        target: to,
        status: onPath ? 'error' : undefined,
        opacity: lit.get(from) && lit.get(to) ? 1 : 0.35
      };
    });
  }

  _onNodeClick(event) {
    emit(this, 'dbp-execution-graph:select', {id: event.detail.node.id});
  }

  _onTurn(event) {
    // The pill's own toggle event would reach the host as a second event per click; the host gets turn-change only.
    event.stopPropagation();
    if (!event.detail.pressed) return;
    emit(this, 'dbp-execution-graph:turn-change', {value: event.detail.value});
  }

  // Radio group keys: arrows move the checked turn (wrapping) and move focus with it.
  _onTurnKey(event, index) {
    const turns = this._turns();
    const moves = {ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1};
    if (!(event.key in moves) || turns.length === 0) return;
    event.preventDefault();
    const next = (moves[event.key] + turns.length) % turns.length;
    emit(this, 'dbp-execution-graph:turn-change', {value: turns[next].value});
    this.updateComplete.then(() => this._turnPills()[next]?.focus());
  }

  render() {
    const nodes = this._nodes();
    if (nodes.length === 0) {
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state
        state="empty"
        heading=${i18n.getMessage('No executions recorded')}
        body=${i18n.getMessage('Executions appear here once the trace has run.')}
      ></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    const path = failedPath(nodes, this._edges());
    const hasFailed = nodes.some((node) => node.status === 'error');
    const lit = nodes.filter((node) => isLit(node, this.turnFilter)).length;
    const caption =
      this.turnFilter === 'all' || !this.turnFilter
        ? hasFailed
          ? nodes.length === 1
            ? i18n.getMessage('1 node · failed path highlighted')
            : i18n.getMessage('{0} nodes · failed path highlighted', [formatValue(nodes.length, 'integer')])
          : nodes.length === 1
            ? i18n.getMessage('1 node')
            : i18n.getMessage('{0} nodes', [formatValue(nodes.length, 'integer')])
        : lit === 1
          ? i18n.getMessage('1 execution lit; the rest are dimmed.')
          : i18n.getMessage('{0} executions lit; the rest are dimmed.', [formatValue(lit, 'integer')]);
    const turns = this._turns();
    const values = turns.map((turn) => turn.value);
    // The checked turn is the tab stop; with no matching turn, the first one is.
    const active = values.includes(this.turnFilter) ? this.turnFilter : values[0];
    return html`<section class="column" role="group" aria-labelledby="graph-title">
      <h2 class="heading" id="graph-title">${this.label || i18n.getMessage('Execution graph')}</h2>
      ${turns.length > 0
        ? html`<div class="turns" role="radiogroup" aria-label=${i18n.getMessage('Filter graph by turn')}>
            ${turns.map(
              (turn, index) => html`<x-2350307-dashboar-dashboard-boilerplate-toggle-pill
                role-mode="radio"
                label=${turn.label}
                value=${turn.value}
                ?pressed=${turn.value === this.turnFilter}
                .tabStop=${turn.value === active}
                @dbp-toggle-pill:toggle=${this._onTurn}
                @keydown=${(event) => this._onTurnKey(event, index)}
              ></x-2350307-dashboar-dashboard-boilerplate-toggle-pill>`
            )}
          </div>`
        : nothing}
      <p class="caption" role="status">${caption}</p>
      <p class="caption">${i18n.getMessage('Drag or use the arrow keys to pan. Fit to screen shows every execution.')}</p>
      <aiux-node-map
        layout="horizontal"
        height="560px"
        max-node-screen-ratio="0.3"
        popover-trigger="none"
        node-component-tag=${CARD_TAG}
        .nodes=${this._mapNodes(path)}
        .edges=${this._mapEdges(path)}
        @aiux-node-map:node-click=${this._onNodeClick}
        @aiux-node-map:zoom-change=${this._onZoom}
      >
        <div slot="bottom-start">${extensions.toolbar()}</div>
        <div slot="bottom-end">${extensions.minimap()}</div>
      </aiux-node-map>
    </section>`;
  }
}
