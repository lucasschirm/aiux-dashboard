import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {datavizTokens} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';

// Real values, negatives included; a missing or non-finite value is null.
const finiteOrNull = (value) => (Number.isFinite(value) ? value : null);

/**
 * Grid of cells, one per row and column, shaded on one sequential hue from
 * the smallest to the largest value. Every cell has a title with its row,
 * column and value. A gradient legend names the two ends, and a table lists
 * every value, so the colours are never the only way to read the grid.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-heatmap')
export default class Heatmap extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Row labels, top to bottom')})
  rows = [];

  @property({type: Array, description: i18n.getMessage('Column labels, left to right')})
  columns = [];

  @property({type: Array, description: i18n.getMessage('Values as an array of rows; each row lists one value per column')})
  values = [];

  @property({type: String, description: i18n.getMessage('Accessible name of the grid and its table')})
  label = '';

  @property({type: String, attribute: 'legend-low', description: i18n.getMessage('Legend text for the lightest cells; empty uses Fewer')})
  legendLow = '';

  @property({type: String, attribute: 'legend-high', description: i18n.getMessage('Legend text for the darkest cells; empty uses More')})
  legendHigh = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
        max-width: 100%;
      }

      .empty {
        margin: 0;
        font-size: 0.8125rem;
        line-height: 1.125rem;
        color: var(--color-text-secondary);
      }

      .grid {
        display: grid;
        gap: 2px;
        min-width: 0;
        font-size: 0.625rem;
        line-height: 1rem;
        font-variant-numeric: tabular-nums;
        color: var(--color-text-tertiary);
      }

      .head {
        min-width: 0;
        text-align: center;
        overflow: hidden;
        white-space: nowrap;
      }

      .row-label {
        align-self: center;
        max-width: 7rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: start;
      }

      .cell {
        height: 1rem;
        min-width: 0;
        border-radius: 3px;
      }

      .legend {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
        font-size: 0.75rem;
        line-height: 1rem;
        color: var(--color-text-secondary);
      }

      .ramp {
        display: block;
        width: 5.5rem;
        height: 0.5rem;
        border-radius: 4px;
        background: linear-gradient(90deg, var(--color-base-300), var(--dbp-seq-650));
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
        .cell,
        .ramp {
          forced-color-adjust: none;
        }

        .cell {
          border: 1px solid CanvasText;
        }
      }
    `
  ];

  render() {
    const rows = (Array.isArray(this.rows) ? this.rows : []).map((r) => String(r));
    const columns = (Array.isArray(this.columns) ? this.columns : []).map((c) => String(c));
    if (!rows.length || !columns.length) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }
    const grid = rows.map((_, r) =>
      columns.map((_c, c) => finiteOrNull(Array.isArray(this.values?.[r]) ? this.values[r][c] : undefined))
    );
    // Only the positive part shades the cells; a negative value keeps the empty colour.
    const largest = Math.max(0, ...grid.flat().filter((v) => v !== null));
    const name = this.label || i18n.getMessage('Heatmap');
    const low = this.legendLow || i18n.getMessage('Fewer');
    const high = this.legendHigh || i18n.getMessage('More');
    const template = `auto repeat(${columns.length}, minmax(0, 1fr))`;

    // Shade as a share of the largest value; a missing value stays the empty colour.
    const shade = (v) => (v === null || largest === 0 ? 0 : Math.round((Math.max(0, v) / largest) * 100));

    return html`
      <div class="grid" style=${styleMap({gridTemplateColumns: template})} aria-hidden="true">
        <span></span>
        ${columns.map((c) => html`<span class="head" title=${c}>${c}</span>`)}
        ${rows.map(
          (row, r) => html`
            <span class="row-label" title=${row}>${row}</span>
            ${columns.map((column, c) => {
              const v = grid[r][c];
              const title = i18n.getMessage('{0} {1}: {2}', [row, column, v === null ? '—' : formatValue(v, 'integer')]);
              return html`<span
                class="cell"
                title=${title}
                style=${styleMap({
                  background: `color-mix(in oklab, var(--dbp-seq-650) ${shade(v)}%, var(--color-base-300))`
                })}
              ></span>`;
            })}
          `
        )}
      </div>
      <div class="legend" aria-hidden="true">
        <span>${low}</span>
        <span class="ramp"></span>
        <span>${high}</span>
      </div>
      <div class="sr-only"><table>
        <caption>${name}</caption>
        <thead>
          <tr>
            <th scope="col">${i18n.getMessage('Row')}</th>
            ${columns.map((c) => html`<th scope="col">${c}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            (row, r) => html`<tr>
              <th scope="row">${row}</th>
              ${columns.map((_c, c) => html`<td>${grid[r][c] === null ? '—' : formatValue(grid[r][c], 'integer')}</td>`)}
            </tr>`
          )}
        </tbody>
      </table></div>
    `;
  }
}
