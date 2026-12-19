import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {styleMap} from 'lit/directives/style-map.js';
import {datavizTokens, SERIES, toneVar} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/chart-legend/chart-legend.js';
import '../../atoms/share-bar/share-bar.js';
import '../../atoms/status-badge/status-badge.js';
import '../../atoms/delta-indicator/delta-indicator.js';

const LEGENDS = ['table', 'grid', 'inline'];
const BAR_SIZES = ['sm', 'md', 'lg', 'xl'];
const NOTE_ICON = {warning: 'triangle-exclamation', error: 'triangle-exclamation', success: 'circle-check', info: 'circle-info'};

// Sum of the positive finite values: the total the shares are measured against.
const sumOf = (segments) =>
  segments.reduce((sum, s) => (Number.isFinite(s.value) && s.value > 0 ? sum + s.value : sum), 0);

// Segments as plain values: a missing colour takes the fixed series order, a
// missing value is an em dash and has no share, and the share is a whole percent.
const normalise = (segments) => {
  const items = (Array.isArray(segments) ? segments : []).filter((s) => s && typeof s === 'object');
  const total = sumOf(items);
  return items.map((s, i) => {
    const value = Number.isFinite(s.value) ? s.value : null;
    const share = value !== null && value > 0 && total > 0 ? value / total : 0;
    const shareText = formatValue(share, 'percent', {digits: 0});
    return {
      label: String(s.label ?? ''),
      value,
      share,
      valueText: s.valueText === undefined || s.valueText === null ? (value === null ? '—' : shareText) : String(s.valueText),
      meta: s.meta === undefined || s.meta === null ? '' : String(s.meta),
      color: s.color || SERIES[i] || 'var(--dbp-viz-muted)'
    };
  });
};

/**
 * Breakdown of a total into shares: an optional total with its change, a
 * share bar, a legend (table with detail columns, grid or inline) and a
 * note row for partial data. Shares are of the sum of the segments.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-share-breakdown')
export default class ShareBreakdown extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Card heading; names the region and the bar')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Short line under the heading')})
  description = '';

  @property({type: Array, description: i18n.getMessage('Segments as {label, value, valueText?, meta?, color?}')})
  segments = [];

  @property({type: Object, description: i18n.getMessage('Total as {value, format, valueText?, label?, tone?, delta?}; null hides it')})
  total = null;

  @property({type: String, description: i18n.getMessage('Legend layout: table, grid or inline')})
  legend = 'table';

  @property({type: String, attribute: 'bar-size', description: i18n.getMessage('Share bar height: sm, md, lg or xl')})
  barSize = 'sm';

  @property({type: Object, description: i18n.getMessage('Partial-data note as {tone, text}; null hides it')})
  note = null;

  @property({type: Object, description: i18n.getMessage('Badge in the header as {tone, label}; null hides it')})
  badge = null;

  static styles = [datavizTokens, css`
    /* A grid so the card fills the row height when the host sits in a grid or flex row that sets one. */
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
      max-width: 100%;
    }
    x-2350307-dashboar-dashboard-boilerplate-section-card {
      height: 100%;
      min-width: 0;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    .total {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 10px;
      min-width: 0;
    }
    .total-value {
      font-size: 28px;
      line-height: 34px;
      font-weight: 600;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .total-label {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-secondary);
    }
    .table th,
    .table td {
      padding: 6px 0;
      vertical-align: middle;
      text-align: start;
      font-weight: 400;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .table tr:last-child th,
    .table tr:last-child td {
      border-bottom: 0;
    }
    /* The header row stays in the table (semantics survive in Safari) with no height,
       padding or borders; the header text is in .sr-only spans. */
    .table thead tr {
      height: 0;
    }
    .table thead th {
      height: 0;
      padding: 0;
      border: 0;
      line-height: 0;
    }
    .table tbody th {
      font-weight: 400;
      color: var(--color-text-secondary);
    }
    .table .num {
      padding-inline-start: 12px;
      text-align: end;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .table .value {
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .table .meta {
      white-space: nowrap;
      color: var(--color-text-tertiary);
    }
    .name {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .swatch {
      flex: none;
      width: 10px;
      height: 10px;
      border-radius: 3px;
    }
    .empty {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-secondary);
    }
    .note {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      font-weight: 400;
      min-width: 0;
    }
    .note span:last-child {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .note svg {
      flex: none;
      margin-top: 1px;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
      border: 0;
    }
    @media (forced-colors: active) {
      .swatch {
        forced-color-adjust: none;
      }
    }
  `];

  renderTotal(total) {
    const value = Number.isFinite(total.value) ? total.value : null;
    const shown = total.valueText ?? formatValue(value, total.format ?? 'number');
    const change = total.delta && Number.isFinite(total.delta.value) ? total.delta.value : null;
    const direction = total.delta?.direction ?? (change === null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat');
    const sentiment = total.delta?.sentiment ?? (direction === 'up' ? 'good' : direction === 'down' ? 'bad' : 'neutral');
    const signed =
      total.delta?.valueText ??
      (change !== null && change > 0 ? `+${formatValue(change, total.delta.format ?? 'integer')}` : formatValue(change, total.delta?.format ?? 'integer'));
    const color = total.tone ? `color: ${toneVar(total.tone)}` : nothing;
    return html`<div class="total">
      <span class="total-value" style=${color}>${shown}</span>
      ${total.label ? html`<span class="total-label">${total.label}</span>` : nothing}
      ${total.delta
        ? html`<x-2350307-dashboar-dashboard-boilerplate-delta-indicator
            .value=${change}
            .valueText=${signed}
            .format=${total.delta.format ?? 'integer'}
            .direction=${direction}
            .sentiment=${sentiment}
          ></x-2350307-dashboar-dashboard-boilerplate-delta-indicator>`
        : nothing}
    </div>`;
  }

  renderTable(items) {
    if (!items.length) return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    const hasMeta = items.some((item) => item.meta !== '');
    return html`<table class="table" aria-label=${this.heading || i18n.getMessage('Breakdown')}>
      <thead>
        <tr>
          <th scope="col"><span class="sr-only">${i18n.getMessage('Segment')}</span></th>
          ${hasMeta ? html`<th scope="col" class="num"><span class="sr-only">${i18n.getMessage('Detail')}</span></th>` : nothing}
          <th scope="col" class="num"><span class="sr-only">${i18n.getMessage('Value')}</span></th>
        </tr>
      </thead>
      <tbody>
        ${items.map(
          (item) => html`<tr>
            <th scope="row">
              <span class="name">
                <span class="swatch" style=${styleMap({backgroundColor: item.color})} aria-hidden="true"></span>
                <span>${item.label}</span>
              </span>
            </th>
            ${hasMeta ? html`<td class="num meta">${item.meta}</td>` : nothing}
            <td class="num value">${item.valueText}</td>
          </tr>`
        )}
      </tbody>
    </table>`;
  }

  render() {
    const items = normalise(this.segments);
    const legend = LEGENDS.includes(this.legend) ? this.legend : 'table';
    const size = BAR_SIZES.includes(this.barSize) ? this.barSize : 'sm';
    const note = this.note && this.note.text ? this.note : null;
    const noteIcon = NOTE_ICON[note?.tone] ?? 'circle-info';
    const noteColor = toneVar(note?.tone ?? 'warning');
    const chartItems = items.map((item) => ({label: item.label, color: item.color, valueText: item.valueText}));
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${this.heading} description=${this.description} heading-level="2">
      ${this.badge
        ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badge" tone=${this.badge.tone ?? 'neutral'} label=${this.badge.label ?? ''}></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
        : nothing}
      <div class="body">
        ${this.total ? this.renderTotal(this.total) : nothing}
        <x-2350307-dashboar-dashboard-boilerplate-share-bar
          .segments=${items.map((item) => ({label: item.label, value: item.value, color: item.color}))}
          size=${size}
          label=${this.heading || i18n.getMessage('Share')}
        ></x-2350307-dashboar-dashboard-boilerplate-share-bar>
        ${legend === 'table'
          ? this.renderTable(items)
          : html`<x-2350307-dashboar-dashboard-boilerplate-chart-legend
              .items=${chartItems}
              layout=${legend}
              label=${i18n.getMessage('Legend')}
            ></x-2350307-dashboar-dashboard-boilerplate-chart-legend>`}
        ${note
          ? html`<p class="note" style=${`color: ${noteColor}`}>
              ${icon({name: noteIcon, size: 'xs'})}
              <span>${note.text}</span>
            </p>`
          : nothing}
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }
}
