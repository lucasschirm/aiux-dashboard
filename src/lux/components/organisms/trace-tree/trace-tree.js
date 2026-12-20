import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import '../../atoms/kind-chip/kind-chip.js';
import '../../atoms/status-badge/status-badge.js';
import '../../atoms/status-dot/status-dot.js';

const STATUS_TONE = {error: 'error', success: 'success', running: 'info'};

// Status text for the dot's screen-reader label. A failed row is labelled by its Failed badge.
function statusLabel(status) {
  if (status === 'success') return i18n.getMessage('Completed');
  if (status === 'running') return i18n.getMessage('Running');
  return i18n.getMessage('Not recorded');
}

// Matches the label or kind, case-insensitively. An empty filter matches everything.
function matches(node, query) {
  if (!query) return true;
  const needle = query.toLocaleLowerCase();
  return `${node.kind ?? ''} ${node.label ?? ''}`.toLocaleLowerCase().includes(needle);
}

/**
 * Execution tree of one trace: one row per node, indented by depth. Rows are
 * buttons; Arrow Up and Down (and Home and End) move focus between them with a
 * roving tab stop. The filter dims non-matching rows and never removes them.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-trace-tree')
export default class TraceTree extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Nodes as {id, kind, label, status, ms, start, depth, turn} objects')})
  nodes = [];

  @property({type: String, attribute: 'selected-id', description: i18n.getMessage('Id of the selected node')})
  selectedId = '';

  @property({type: String, description: i18n.getMessage('Text to match on label and kind; non-matching rows are dimmed')})
  filter = '';

  @property({type: String, description: i18n.getMessage('Accessible name of the list')})
  label = '';

  @property({
    type: Boolean,
    attribute: 'hide-total',
    description: i18n.getMessage('Hide the total count line when no filter is set (the host shows its own caption)')
  })
  hideTotal = false;

  @state() _focusId = '';

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .node-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
      min-height: 36px;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 13px;
      text-align: start;
      cursor: pointer;
    }
    .node-btn:hover {
      background: var(--color-base-200);
    }
    .node-btn[aria-pressed='true'] {
      background: var(--color-base-100);
      border-color: var(--color-primary);
      box-shadow: inset 3px 0 0 var(--color-primary);
    }
    .node-btn:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    /* Non-matching rows are muted without opacity, which drops text below the contrast
       minimum: labels and durations take the tertiary text colour, and the kind chip and
       status dot are desaturated (their text and fills keep their luminance). */
    .dim .label {
      color: var(--color-text-tertiary);
    }
    .dim .muted {
      filter: grayscale(1);
    }
    .label {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .failed {
      color: var(--color-error);
      font-weight: 600;
    }
    .duration {
      flex: none;
      font-size: 12px;
      color: var(--color-text-tertiary);
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .count {
      margin: 0 0 8px;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
    }
    @media (max-width: 39.99rem) {
      .node-btn {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .dim .muted {
        filter: none;
      }
      .node-btn {
        forced-color-adjust: none;
        border: 1px solid ButtonBorder;
        color: ButtonText;
      }
      .node-btn[aria-pressed='true'] {
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
      .node-btn:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  // The row that takes the Tab stop: the last focused row, else the selected row, else the first.
  _tabStopId(nodes) {
    if (this._focusId && nodes.some((n) => n.id === this._focusId)) return this._focusId;
    if (this.selectedId && nodes.some((n) => n.id === this.selectedId)) return this.selectedId;
    return nodes[0]?.id ?? '';
  }

  _moveFocus(index) {
    const nodes = this._nodes();
    if (nodes.length === 0) return;
    const next = nodes[Math.max(0, Math.min(nodes.length - 1, index))];
    this._focusId = next.id;
    this.updateComplete.then(() => this.renderRoot.querySelector(`[data-id="${CSS.escape(next.id)}"]`)?.focus());
  }

  _onKeydown(event, index) {
    const last = this._nodes().length - 1;
    const moves = {ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: last};
    if (!(event.key in moves)) return;
    event.preventDefault();
    this._moveFocus(moves[event.key]);
  }

  _nodes() {
    return Array.isArray(this.nodes) ? this.nodes : [];
  }

  _row(node, index, tabStop) {
    const failed = node.status === 'error';
    const dimmed = !matches(node, this.filter);
    const indent = {paddingInlineStart: `${Math.max(0, Number(node.depth) || 0) * 18}px`};
    const pressed = node.id === this.selectedId;
    return html`<li style=${styleMap(indent)} class=${dimmed ? 'dim' : nothing}>
      <button
        type="button"
        class="node-btn"
        data-id=${node.id}
        aria-pressed=${pressed ? 'true' : 'false'}
        tabindex=${node.id === tabStop ? '0' : '-1'}
        @focus=${() => {
          this._focusId = node.id;
        }}
        @keydown=${(event) => this._onKeydown(event, index)}
        @click=${() => emit(this, 'dbp-trace-tree:select', {id: node.id})}
      >
        <x-2350307-dashboar-dashboard-boilerplate-kind-chip class="muted" kind=${node.kind}></x-2350307-dashboar-dashboard-boilerplate-kind-chip>
        <span class=${`label ${failed ? 'failed' : ''}`} title=${node.label ?? nothing}>${node.label}</span>
        <span class="duration">${formatValue(node.ms, 'duration')}</span>
        ${failed
          ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
              tone="error"
              size="xs"
              label=${i18n.getMessage('Failed')}
            ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
          : nothing}
        <x-2350307-dashboar-dashboard-boilerplate-status-dot
          class="muted"
          tone=${STATUS_TONE[node.status] ?? 'neutral'}
          label=${failed ? '' : statusLabel(node.status)}
        ></x-2350307-dashboar-dashboard-boilerplate-status-dot>
      </button>
    </li>`;
  }

  render() {
    const nodes = this._nodes();
    const query = this.filter ?? '';
    const matched = nodes.filter((n) => matches(n, query)).length;
    const tabStop = this._tabStopId(nodes);
    // The status region stays in the DOM so filter results are announced; only the idle total can be hidden.
    let caption = '';
    // The singular is keyed on the total: "of 1 execution" is the noun the caption counts.
    if (query) {
      caption =
        nodes.length === 1
          ? i18n.getMessage('{0} of 1 execution matches', [formatValue(matched, 'integer')])
          : i18n.getMessage('{0} of {1} executions match', [formatValue(matched, 'integer'), formatValue(nodes.length, 'integer')]);
    } else if (!this.hideTotal) {
      caption =
        nodes.length === 1
          ? i18n.getMessage('1 recorded execution')
          : i18n.getMessage('{0} recorded executions', [formatValue(nodes.length, 'integer')]);
    }
    return html`<p class="count" role="status">${caption}</p>
      <ul aria-label=${this.label || nothing}>
        ${nodes.map((node, index) => this._row(node, index, tabStop))}
      </ul>`;
  }
}
