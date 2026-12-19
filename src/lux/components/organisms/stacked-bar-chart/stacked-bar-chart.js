import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct} from '../../shared/chart-math.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue, resolveLocale} from '../../shared/format.js';

// At most this many category labels show; the rest stay in the table and title.
const MAX_LABELS = 6;

/**
 * Columns of stacked segments, one column per category. The first series is
 * the bottom segment. Columns share one scale, the largest column total, and
 * are focusable one at a time (Arrow keys, Home and End). Hovering or
 * focusing a column dims the others and writes its exact values into a status
 * readout. A table lists every value.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-stacked-bar-chart')
export default class StackedBarChart extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Category labels along the x axis, in order')})
  categories = [];

  @property({type: Array, description: i18n.getMessage('Series as {label, values, tone}; the first series is the bottom segment')})
  series = [];

  @property({type: Number, description: i18n.getMessage('Height of the plot area in pixels')})
  height = 150;

  @property({type: String, description: i18n.getMessage('Accessible name of the chart and its table')})
  label = '';

  @state() _hover = null;

  @state() _focusIndex = 0;

  @state() _focusWithin = null;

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

      .plot {
        display: grid;
        gap: 4px;
        align-items: end;
        min-width: 0;
        border-bottom: 1px solid var(--dbp-viz-axis);
      }

      .column {
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 2px;
        min-width: 0;
        height: 100%;
        border-radius: 4px;
        opacity: 1;
        transition: opacity var(--duration-sm) linear;
      }

      .column.dimmed {
        opacity: 0.45;
      }

      .column:focus-visible {
        outline: solid 2px var(--color-primary);
        outline-offset: 2px;
      }

      .segment {
        display: block;
        width: 100%;
        min-height: 0;
      }

      .segment.top {
        border-radius: 3px 3px 0 0;
      }

      .labels {
        display: grid;
        gap: 4px;
        min-width: 0;
        margin-top: 4px;
        font-size: 0.6875rem;
        line-height: 1rem;
        font-variant-numeric: tabular-nums;
        color: var(--color-text-tertiary);
      }

      .label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .readout {
        margin: 8px 0 0;
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
        font-size: 0.75rem;
        line-height: 1rem;
        color: var(--color-text-secondary);
        overflow-wrap: anywhere;
      }

      .readout-name {
        font-weight: 600;
        color: var(--color-text-primary);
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

      @media (prefers-reduced-motion: reduce) {
        .column {
          transition: none;
        }
      }

      @media (forced-colors: active) {
        .segment {
          forced-color-adjust: none;
        }

        .plot {
          border-bottom-color: CanvasText;
        }

        .column:focus-visible {
          outline-color: Highlight;
        }
      }
    `
  ];

  _count() {
    return Array.isArray(this.categories) ? this.categories.length : 0;
  }

  _onEnter(index) {
    this._hover = index;
  }

  _onLeave() {
    this._hover = null;
  }

  _onFocus(index) {
    this._focusWithin = index;
    this._focusIndex = index;
  }

  _onBlur() {
    this._focusWithin = null;
  }

  async _onKeyDown(event) {
    const n = this._count();
    if (!n) return;
    const current = Math.min(this._focusIndex, n - 1);
    const targets = {ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: n - 1};
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = Math.min(n - 1, Math.max(0, targets[event.key]));
    this._focusIndex = next;
    await this.updateComplete;
    this.renderRoot.querySelector(`[data-index="${next}"]`)?.focus();
  }

  render() {
    const categories = (Array.isArray(this.categories) ? this.categories : []).map((c) => String(c));
    const n = categories.length;
    if (!n) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }
    const series = (Array.isArray(this.series) ? this.series : [])
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        label: String(item.label ?? ''),
        tone: item.tone || 'series-1',
        // Real values (negatives included) for titles and the table; null when missing.
        values: Array.from({length: n}, (_, i) => (Number.isFinite(item.values?.[i]) ? item.values[i] : null))
      }));
    // Segments and the shared scale use only the positive part; a negative value has no bar.
    const positive = (v) => (v === null ? 0 : Math.max(0, v));
    const totals = categories.map((_, i) => series.reduce((sum, item) => sum + positive(item.values[i]), 0));
    const largest = Math.max(0, ...totals);
    const focus = Math.min(this._focusIndex, n - 1);
    const hovered = this._hover !== null && this._hover < n ? this._hover : null;
    const focusedColumn = this._focusWithin !== null && this._focusWithin < n ? this._focusWithin : null;
    const active = hovered ?? focusedColumn;
    const name = this.label || i18n.getMessage('Stacked bars');
    const valueText = (v) => formatValue(v, 'integer');
    const partText = (item, v) => i18n.getMessage('{0} {1}', [item.label, valueText(v)]);
    const stride = Math.max(1, Math.ceil(n / MAX_LABELS));
    const plotHeight = Number.isFinite(this.height) && this.height > 0 ? this.height : 150;
    const columns = `repeat(${n}, minmax(0, 1fr))`;

    return html`
      <div
        class="plot"
        style=${styleMap({height: `${plotHeight}px`, gridTemplateColumns: columns, gridTemplateRows: '100%'})}
        @mouseleave=${this._onLeave}
      >
        ${categories.map((category, i) => {
          // Segments top to bottom, skipping empty ones; the top one gets the rounded end.
          const parts = series.map((item) => ({...item, value: positive(item.values[i])})).filter((item) => item.value > 0);
          const topLabel = parts.at(-1)?.label;
          // Every series with a value, with its real number (negatives included), as the column's name.
          const summary = new Intl.ListFormat(resolveLocale(), {style: 'long', type: 'conjunction'}).format(
            series.filter((item) => item.values[i] !== null).map((item) => partText(item, item.values[i]))
          );
          return html`<div
            class=${active === null || active === i ? 'column' : 'column dimmed'}
            role="group"
            tabindex=${i === focus ? '0' : '-1'}
            data-index=${i}
            aria-label=${i18n.getMessage('{0}: {1}', [category, summary || valueText(null)])}
            title=${category}
            @mouseenter=${() => this._onEnter(i)}
            @focus=${() => this._onFocus(i)}
            @blur=${this._onBlur}
            @keydown=${this._onKeyDown}
          >
            ${parts
              .slice()
              .reverse()
              .map(
                (item) => html`<span
                  class=${item.label === topLabel ? 'segment top' : 'segment'}
                  aria-hidden="true"
                  style=${styleMap({
                    height: `${clampPct(item.value, largest)}%`,
                    background: markTone(item.tone)
                  })}
                ></span>`
              )}
          </div>`;
        })}
      </div>
      <div class="labels" style=${styleMap({gridTemplateColumns: columns})} aria-hidden="true">
        ${categories.map((category, i) =>
          i % stride === 0
            ? html`<span class="label" style=${styleMap({gridColumn: `${i + 1} / span ${Math.min(stride, n - i)}`})}>${category}</span>`
            : nothing
        )}
      </div>
      <p class="readout" role="status">
        ${active === null
          ? html`<span>${i18n.getMessage('Hover or focus a column for exact values.')}</span>`
          : html`<span class="readout-name">${categories[active]}</span>
              ${series.map(
                (item) => html`<span>${i18n.getMessage('{0}: {1}', [item.label, valueText(item.values[active])])}</span>`
              )}`}
      </p>
      <div class="sr-only"><table>
        <caption>${name}</caption>
        <thead>
          <tr>
            <th scope="col">${i18n.getMessage('Category')}</th>
            ${series.map((item) => html`<th scope="col">${item.label}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${categories.map(
            (category, i) => html`<tr>
              <th scope="row">${category}</th>
              ${series.map((item) => html`<td>${valueText(item.values[i])}</td>`)}
            </tr>`
          )}
        </tbody>
      </table></div>
    `;
  }
}
