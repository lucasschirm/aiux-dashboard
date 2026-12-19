import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {datavizTokens, SERIES} from '../../shared/dataviz.js';

const LAYOUTS = ['inline', 'grid', 'table'];

// Items as plain values. A missing label reads as an empty string, and a
// missing colour falls back to the fixed series order.
const normalise = (items) =>
  (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item === 'object')
    .map((item, i) => ({
      label: String(item.label ?? ''),
      color: item.color || SERIES[i] || 'var(--dbp-viz-muted)',
      valueText: item.valueText === undefined || item.valueText === null ? '' : String(item.valueText),
      dashed: Boolean(item.dashed)
    }));

// The swatch is a data mark, so it takes the series colour; the label and the
// value text next to it stay in text tokens. A dashed item draws a line.
const swatch = (item) =>
  html`<span
    class=${item.dashed ? 'swatch dashed' : 'swatch'}
    style=${styleMap(item.dashed ? {borderTopColor: item.color} : {background: item.color})}
    aria-hidden="true"
  ></span>`;

/**
 * Key for a multi-series chart: one swatch per series with its label and an
 * optional value. Inline and grid layouts are lists; the table layout is a
 * table of swatch, label and value for exact numbers.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-chart-legend')
export default class ChartLegend extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Entries as {label, color?, valueText?, dashed?}; colour defaults to the series order')})
  items = [];

  @property({type: String, description: i18n.getMessage('Layout: inline, grid or table')})
  layout = 'inline';

  @property({type: String, description: i18n.getMessage('Accessible name of the legend; empty leaves it unnamed')})
  label = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .empty {
        margin: 0;
        font-size: 0.8125rem;
        line-height: 1.125rem;
        color: var(--color-text-secondary);
      }

      ul {
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: 0.75rem;
        line-height: 1rem;
        color: var(--color-text-secondary);
      }

      ul.inline {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 16px;
      }

      ul.grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr));
        gap: 8px 16px;
      }

      .item {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }

      .swatch {
        flex: none;
        display: inline-block;
        width: 0.625rem;
        height: 0.625rem;
        border-radius: 3px;
      }

      .swatch.dashed {
        width: 0.875rem;
        height: 0;
        border-top: 2px dashed;
        border-radius: 0;
      }

      .name {
        min-width: 0;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }

      .value {
        flex: none;
        white-space: nowrap;
        font-weight: 600;
        color: var(--color-text-primary);
      }

      .legend-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.8125rem;
        line-height: 1.125rem;
        color: var(--color-text-secondary);
      }

      .legend-table td {
        padding: 4px 0;
        vertical-align: middle;
      }

      .legend-table .swatch-cell {
        width: 1.25rem;
      }

      .legend-table .value {
        padding-inline-start: 12px;
        text-align: end;
        white-space: nowrap;
      }

      @media (forced-colors: active) {
        .swatch {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const legend = normalise(this.items);
    if (!legend.length) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }
    const name = this.label || nothing;
    const layout = LAYOUTS.includes(this.layout) ? this.layout : 'inline';

    if (layout === 'table') {
      return html`<table class="aiux-table aiux-table-sm legend-table" aria-label=${name}>
        <tbody>
          ${legend.map(
            (item) => html`<tr>
              <td class="swatch-cell">${swatch(item)}</td>
              <td class="name">${item.label}</td>
              <td class="value">${item.valueText}</td>
            </tr>`
          )}
        </tbody>
      </table>`;
    }

    return html`<ul class=${layout} aria-label=${name}>
      ${legend.map(
        (item) => html`<li class="item">
          ${swatch(item)}
          <span class="name">${item.label}</span>
          ${item.valueText ? html`<span class="value">${item.valueText}</span>` : nothing}
        </li>`
      )}
    </ul>`;
  }
}
