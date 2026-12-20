import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';
import '../../atoms/kind-chip/kind-chip.js';
import '../../molecules/chart-legend/chart-legend.js';

// Bar tone by kind (board C14): plan, run and step share series-1, tools series-4,
// LLM calls series-7. A failed node always uses the critical status tone instead.
const KIND_TONE = {PLAN: 'series-1', RUN: 'series-1', STEP: 'series-1', TOOL: 'series-4', LLM: 'series-7'};

// Smallest visible bar, as a share of the track width (board: max(0.5%, ms/span)).
const MIN_WIDTH_PCT = 0.5;

const duration = (ms) => formatValue(ms, 'duration');

// Legend entries; the failed entry names the "· failed" text that labels the row.
function legendItems() {
  return [
    {label: i18n.getMessage('Plan, run and step'), color: 'var(--dbp-series-1)'},
    {label: i18n.getMessage('Tool'), color: 'var(--dbp-series-4)'},
    {label: i18n.getMessage('LLM calls'), color: 'var(--dbp-series-7)'},
    {label: i18n.getMessage('Failed (labelled "· failed")'), color: 'var(--dbp-status-critical)'}
  ];
}

/**
 * Waterfall of one trace on a shared time axis. Each node is a row button:
 * its label column (indent, kind, label) and a track with a bar placed at its
 * recorded start and sized by its duration. Failed bars are critical and say
 * "· failed". Nodes without a recorded start are not charted and are counted.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-waterfall-chart')
export default class WaterfallChart extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Nodes as {id, kind, label, status, ms, start, depth} objects')})
  nodes = [];

  @property({type: Number, description: i18n.getMessage('Axis span in ms; omit or 0 to use the latest end time')})
  span = null;

  @property({type: Number, description: i18n.getMessage('Number of axis intervals')})
  ticks = 4;

  @property({type: String, attribute: 'selected-id', description: i18n.getMessage('Id of the selected row')})
  selectedId = '';

  @property({type: String, description: i18n.getMessage('Accessible name of the chart')})
  label = '';

  static styles = [
    datavizTokens,
    css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    .caption {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    ol {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .axis {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 4px;
      font-size: 11px;
      color: var(--color-text-tertiary);
      font-variant-numeric: tabular-nums;
    }
    .axis-labels {
      display: flex;
      justify-content: space-between;
      gap: 4px;
      min-width: 0;
    }
    .row {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 4px;
      align-items: center;
      width: 100%;
      min-width: 0;
      min-height: 36px;
      padding: 4px 6px;
      border: 1px solid transparent;
      border-radius: 8px;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 12px;
      text-align: start;
      cursor: pointer;
    }
    .row:hover {
      background: var(--color-base-200);
    }
    .row[aria-pressed='true'] {
      background: var(--color-base-100);
      border-color: var(--color-primary);
      box-shadow: inset 3px 0 0 var(--color-primary);
    }
    .row:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    .label {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .label-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .label-text.failed {
      color: var(--color-error);
      font-weight: 600;
    }
    .track {
      position: relative;
      height: 18px;
      min-width: 0;
      border-radius: 4px;
      background: var(--color-base-200);
      overflow: hidden;
    }
    .bar {
      position: absolute;
      top: 3px;
      bottom: 3px;
      min-width: 3px;
      border-radius: 3px;
    }
    /* The spacer keeps the axis labels over the track from 40rem up. It is hidden by
       default and shown by the container rule, so the default must come first. */
    .axis-spacer {
      display: none;
    }
    @container (min-width: 40rem) {
      .row {
        grid-template-columns: 240px minmax(0, 1fr);
        gap: 12px;
      }
      .axis {
        grid-template-columns: 240px minmax(0, 1fr);
        gap: 12px;
      }
      .axis-spacer {
        display: block;
      }
    }
    /* Narrow host: the label stacks above the track. The stack is compacted here (layout
       only); the 44px target minimum for touch comes from the viewport query below. */
    @container (max-width: 30rem) {
      .row {
        gap: 2px;
        padding: 2px 6px;
      }
      .track {
        height: 16px;
      }
    }
    @media (max-width: 39.99rem) {
      .row {
        min-height: 44px;
      }
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .legend {
      margin: 0;
    }
    .empty {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-tertiary);
    }
    @media (forced-colors: active) {
      .track {
        border: 1px solid ButtonBorder;
        forced-color-adjust: auto;
      }
      .bar {
        forced-color-adjust: none;
      }
      .row[aria-pressed='true'] {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
      .row:focus-visible {
        outline-color: Highlight;
      }
    }
  `];

  _nodes() {
    return Array.isArray(this.nodes) ? this.nodes : [];
  }

  // The axis span: the given span when it is a positive number, else the latest end time, else 1 ms.
  _span(timed) {
    if (Number.isFinite(this.span) && this.span > 0) return this.span;
    const latest = timed.reduce((max, n) => Math.max(max, n.start + (Number.isFinite(n.ms) ? n.ms : 0)), 0);
    return latest > 0 ? latest : 1;
  }

  _barStyle(node, span) {
    const left = Math.min(100, Math.max(0, (node.start / span) * 100));
    const duration = Number.isFinite(node.ms) ? node.ms : 0;
    const width = Math.max(MIN_WIDTH_PCT, (duration / span) * 100);
    const failed = node.status === 'error';
    return {
      left: `${left}%`,
      width: `${width}%`,
      background: failed ? markTone('critical') : markTone(KIND_TONE[node.kind] ?? 'series-1')
    };
  }

  _row(node, span) {
    const failed = node.status === 'error';
    const depth = Math.min(Math.max(0, Number(node.depth) || 0), 2);
    const text = failed ? i18n.getMessage('{0} · failed', [node.label]) : node.label;
    const title = i18n.getMessage('{0}: +{1}, {2}', [node.label, duration(node.start), duration(node.ms)]);
    const timing = i18n.getMessage('Starts at +{0}, lasts {1}', [duration(node.start), duration(node.ms)]);
    const pressed = node.id === this.selectedId;
    return html`<li>
      <button
        type="button"
        class="row"
        data-id=${node.id}
        aria-pressed=${pressed ? 'true' : 'false'}
        @click=${() => emit(this, 'dbp-waterfall-chart:select', {id: node.id})}
      >
        <span class="label" style=${styleMap({paddingInlineStart: `${depth * 10}px`})}>
          <x-2350307-dashboar-dashboard-boilerplate-kind-chip kind=${node.kind}></x-2350307-dashboar-dashboard-boilerplate-kind-chip>
          <span class=${`label-text ${failed ? 'failed' : ''}`} title=${text}>${text}</span>
        </span>
        <span class="track">
          <span class="bar" title=${title} style=${styleMap(this._barStyle(node, span))}></span>
        </span>
        <span class="sr-only">${timing}</span>
      </button>
    </li>`;
  }

  // Axis labels in seconds, or in milliseconds for spans under one second. Fractions keep
  // sub-unit steps distinct, so no label repeats (a 1 ms span would otherwise read 0 s four times).
  _axis(span) {
    const count = Math.max(1, Math.trunc(Number(this.ticks)) || 4);
    const inMs = span < 1000;
    const step = span / count / (inMs ? 1 : 1000);
    const digits = step < 1 ? 2 : 0;
    const labels = Array.from({length: count + 1}, (_, i) => {
      const value = (span * i) / count / (inMs ? 1 : 1000);
      return inMs
        ? i18n.getMessage('{0} ms', [formatValue(value, 'number', {digits})])
        : i18n.getMessage('{0} s', [formatValue(value, 'number', {digits})]);
    });
    return html`<div class="axis" aria-hidden="true">
      <span class="axis-spacer"></span>
      <span class="axis-labels">${labels.map((text) => html`<span>${text}</span>`)}</span>
    </div>`;
  }

  render() {
    const nodes = this._nodes();
    const timed = nodes.filter((n) => Number.isFinite(n.start)).sort((a, b) => a.start - b.start);
    const untimed = nodes.length - timed.length;
    const span = this._span(timed);
    return html`<div class="stack" role="group" aria-label=${this.label || nothing}>
      <p class="caption">${i18n.getMessage('Shared recorded time axis, not a critical path. Span {0}.', [duration(span)])}</p>
      <x-2350307-dashboar-dashboard-boilerplate-chart-legend
        class="legend"
        .items=${legendItems()}
        layout="inline"
        label=${i18n.getMessage('Waterfall legend')}
      ></x-2350307-dashboar-dashboard-boilerplate-chart-legend>
      ${timed.length === 0
        ? html`<p class="empty">${i18n.getMessage('No timed executions')}</p>`
        : html`${this._axis(span)}<ol>${timed.map((node) => this._row(node, span))}</ol>`}
      ${untimed > 0
        ? html`<p class="caption">${untimed === 1
            ? i18n.getMessage('1 node has no recorded interval and is not charted.')
            : i18n.getMessage('{0} nodes have no recorded interval and are not charted.', [formatValue(untimed, 'integer')])}</p>`
        : nothing}
    </div>`;
  }
}
