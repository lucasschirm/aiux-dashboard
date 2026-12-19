import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct} from '../../shared/chart-math.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';

const finiteOrNull = (value) => (Number.isFinite(value) ? value : null);

/**
 * Vertical bars for a distribution. Each bar is sized against the largest
 * bin; the bin label sits under it and the full label and value are its
 * hover title. The visual bars are hidden from assistive technology; a table
 * lists every bin with its exact value.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-histogram')
export default class Histogram extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Bins as {label, value, title?}, in axis order')})
  bins = [];

  @property({type: String, description: i18n.getMessage('Value format: percent, integer, number or compact')})
  format = 'percent';

  @property({type: Number, description: i18n.getMessage('Height of the plot area in pixels')})
  height = 96;

  @property({type: String, description: i18n.getMessage('Colour of the bars: a tone name or series-1 to series-8')})
  tone = 'series-1';

  @property({type: String, description: i18n.getMessage('Accessible name of the table alternative; empty uses the caption')})
  label = '';

  @property({type: String, description: i18n.getMessage('Visible text under the chart; empty shows none')})
  caption = '';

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

      .plot {
        display: flex;
        align-items: flex-end;
        gap: 4px;
        min-width: 0;
        border-bottom: 1px solid var(--dbp-viz-axis);
      }

      .bar {
        flex: 1 1 0;
        min-width: 0;
        border-radius: 4px 4px 0 0;
      }

      .ticks {
        display: flex;
        gap: 4px;
        margin-top: 0.25rem;
        min-width: 0;
        font-size: 0.6875rem;
        line-height: 1rem;
        color: var(--color-text-tertiary);
      }

      /* Tick labels wrap to two lines; a longer label is clamped, with the
         full text in its title. */
      .tick {
        flex: 1 1 0;
        min-width: 0;
        overflow: hidden;
        text-align: center;
        overflow-wrap: anywhere;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }

      .caption {
        display: block;
        margin-top: 0.25rem;
        font-size: 0.875rem;
        line-height: 1.25rem;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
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
        .plot {
          border-bottom-color: CanvasText;
        }

        .bar {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const list = (Array.isArray(this.bins) ? this.bins : []).filter((bin) => bin && typeof bin === 'object');
    if (!list.length) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }
    const values = list.map((bin) => finiteOrNull(bin.value));
    const max = Math.max(0, ...values.filter((value) => value !== null));
    const color = markTone(this.tone);
    const plotHeight = Number.isFinite(this.height) && this.height > 0 ? this.height : 96;
    const labels = list.map((bin) => String(bin.label ?? ''));
    const texts = list.map((bin, i) => formatValue(values[i], this.format));
    const tableName = this.label || this.caption || i18n.getMessage('Histogram values');

    return html`
      <div aria-hidden="true">
        <div class="plot" style=${styleMap({height: `${plotHeight}px`})}>
          ${list.map((bin, i) => {
            const title = bin.title
              ? String(bin.title)
              : i18n.getMessage('{0}: {1}', [labels[i], texts[i]]);
            return html`<span
              class="bar"
              title=${title}
              style=${styleMap({height: `${clampPct(values[i] ?? 0, max)}%`, background: color})}
            ></span>`;
          })}
        </div>
        <div class="ticks">
          ${labels.map((label) => html`<span class="tick" title=${label}>${label}</span>`)}
        </div>
      </div>
      ${this.caption ? html`<span class="caption">${this.caption}</span>` : nothing}
      <div class="sr-only"><table>
        <caption>${tableName}</caption>
        <thead>
          <tr>
            <th scope="col">${i18n.getMessage('Bin')}</th>
            <th scope="col">${i18n.getMessage('Value')}</th>
          </tr>
        </thead>
        <tbody>
          ${labels.map(
            (label, i) => html`<tr>
              <th scope="row">${label}</th>
              <td>${texts[i]}</td>
            </tr>`
          )}
        </tbody>
      </table></div>
    `;
  }
}
