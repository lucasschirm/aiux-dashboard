import {html, css, svg, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct, linearScale, niceTicks} from '../../shared/chart-math.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue, resolveLocale} from '../../shared/format.js';

// Plot box in SVG units. The SVG stretches to the plot box (preserveAspectRatio
// none), so dots, crosshair and tooltip are HTML positioned by percentage.
const W = 600;
const H = 200;

const finiteOrNull = (value) => (Number.isFinite(value) ? value : null);
const round = (n) => Math.round(n * 100) / 100;

// Short date for axis labels ("Nov 21"), in UTC so a date never shifts.
function shortDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(resolveLocale(), {month: 'short', day: 'numeric', timeZone: 'UTC'}).format(date);
}

// Evenly spaced indices for the x labels, first and last included.
function labelIndices(n, count) {
  const wanted = Math.max(1, Math.min(n, Math.trunc(count) || 1));
  if (wanted === 1) return [0];
  const indices = [];
  for (let k = 0; k < wanted; k += 1) {
    const index = Math.round((k * (n - 1)) / (wanted - 1));
    if (indices.at(-1) !== index) indices.push(index);
  }
  return indices;
}

/**
 * Daily trend: one or more series over an ordered list of dates, with an
 * optional dashed average and an optional strip of small bars below the plot
 * (for example failures per day). Hover, or focus the plot and use the arrow
 * keys, to read one date: a crosshair, a tooltip and a status readout show
 * every series at that date. Numbers are formatted here; missing values
 * (null) leave a gap in the line.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-trend-chart')
export default class TrendChart extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('ISO dates along the x axis, in order')})
  dates = [];

  @property({type: Array, description: i18n.getMessage('Series as {label, values, tone, area?}; values align with dates')})
  series = [];

  @property({type: Boolean, description: i18n.getMessage('Draw a dashed line at the average of the first series')})
  average = false;

  @property({type: Object, description: i18n.getMessage('Strip below the plot as {label, values, tone, valueLabel}; null for none')})
  strip = null;

  @property({type: String, description: i18n.getMessage('Value format: integer, number, percent or compact')})
  format = 'integer';

  @property({type: Number, attribute: 'y-ticks', description: i18n.getMessage('Number of y-axis intervals')})
  yTicks = 4;

  @property({type: Number, attribute: 'x-label-count', description: i18n.getMessage('Number of x-axis date labels')})
  xLabelCount = 5;

  @property({type: Number, attribute: 'y-max', description: i18n.getMessage('Top of the y axis; empty uses the largest value')})
  yMax = null;

  @property({type: String, description: i18n.getMessage('Accessible name of the plot; empty uses a default')})
  label = '';

  @state() _active = null;

  @state() _focused = false;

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

      .chart {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        column-gap: 8px;
        row-gap: 4px;
        min-width: 0;
      }

      .yaxis {
        position: relative;
        min-width: 2.25rem;
        height: ${H}px;
      }

      /* Invisible in-flow copy of the widest tick, so the axis column fits it. */
      .sizer {
        display: inline-block;
        max-width: 6rem;
        height: 0;
        overflow: hidden;
        visibility: hidden;
        white-space: nowrap;
        font-size: 0.6875rem;
      }

      .tick {
        position: absolute;
        inset-inline-end: 0;
        max-width: 6rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        transform: translateY(-50%);
        font-size: 0.6875rem;
        line-height: 0.875rem;
        font-variant-numeric: tabular-nums;
        color: var(--color-text-tertiary);
      }

      .plot-wrap {
        position: relative;
        min-width: 0;
        height: ${H}px;
        overflow: hidden;
      }

      .plot-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
      }

      .grid-line {
        stroke: var(--dbp-viz-grid);
        stroke-width: 1;
      }

      .axis-line {
        stroke: var(--dbp-viz-axis);
        stroke-width: 1;
      }

      .average-line {
        stroke: var(--color-text-tertiary);
        stroke-width: 1;
        stroke-dasharray: 4 4;
      }

      .line {
        fill: none;
        stroke-width: 2;
        stroke-linejoin: round;
        stroke-linecap: round;
      }

      .area {
        opacity: 0.14;
      }

      /* The plot takes focus and pointer input; the crosshair and dots are visual only. */
      /* pan-y keeps vertical page scroll on touch while horizontal drags move the pointer. */
      .plot {
        position: absolute;
        inset: 0;
        border-radius: 4px;
        cursor: crosshair;
        touch-action: pan-y;
      }

      /* The ring is drawn inside the plot (negative offset) because .plot-wrap clips overflow. */
      .plot:focus-visible {
        outline: solid 2px var(--color-primary);
        outline-offset: -2px;
      }

      .crosshair {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 1px;
        background: var(--color-border-default);
        pointer-events: none;
      }

      .dot {
        position: absolute;
        width: 10px;
        height: 10px;
        border-radius: 999px;
        transform: translate(-50%, -50%);
        box-shadow: 0 0 0 2px var(--dbp-viz-surface);
        pointer-events: none;
      }

      .solo {
        position: absolute;
        width: 8px;
        height: 8px;
        border-radius: 999px;
        transform: translate(-50%, -50%);
        pointer-events: none;
      }

      .tip {
        position: absolute;
        top: 8px;
        z-index: 2;
        max-width: 14rem;
        padding: 8px 10px;
        border-radius: 8px;
        font-size: 0.75rem;
        line-height: 1.0625rem;
        pointer-events: none;
        overflow-wrap: anywhere;
        background: var(--color-base-content);
        color: var(--color-base-100);
        box-shadow: var(--shadow-lg);
      }

      .tip-date {
        display: block;
        margin-bottom: 4px;
        font-weight: 600;
      }

      .tip-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .tip-value {
        margin-inline-start: auto;
        padding-inline-start: 16px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .tip-swatch {
        flex: none;
        width: 8px;
        height: 8px;
        border-radius: 2px;
      }

      /* The label shares the axis column, so it is capped at 4.5rem and wraps onto up to three lines, then is clamped
         ("Technical failures" takes two). Long single words break anywhere; title keeps the full text. */
      .strip-label {
        align-self: center;
        max-width: 4.5rem;
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: normal;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
        overflow: hidden;
        font-size: 0.6875rem;
        line-height: 1rem;
        color: var(--color-text-tertiary);
      }

      .strip {
        display: flex;
        align-items: flex-end;
        gap: 2px;
        height: 34px;
        min-width: 0;
        border-bottom: 1px solid var(--dbp-viz-axis);
      }

      .strip-bar {
        flex: 1 1 0;
        min-width: 0;
        border-radius: 2px 2px 0 0;
      }

      .xlabels {
        display: flex;
        justify-content: space-between;
        gap: 4px;
        min-width: 0;
        font-size: 0.6875rem;
        line-height: 1rem;
        font-variant-numeric: tabular-nums;
        color: var(--color-text-tertiary);
      }

      .xlabel {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .readout {
        margin: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
        font-size: 0.75rem;
        line-height: 1rem;
        color: var(--color-text-secondary);
        overflow-wrap: anywhere;
      }

      .readout-date {
        font-weight: 600;
        color: var(--color-text-primary);
      }

      @media (forced-colors: active) {
        .line,
        .area,
        .strip-bar,
        .dot,
        .crosshair {
          forced-color-adjust: none;
        }

        .crosshair {
          background: CanvasText;
        }

        .plot:focus-visible {
          outline-color: Highlight;
        }
      }
    `
  ];

  _count() {
    return Array.isArray(this.dates) ? this.dates.length : 0;
  }

  _onFocus(event) {
    // Keyboard focus only: a mouse click focuses the plot without starting a keyboard position.
    const visible = event.currentTarget.matches(':focus-visible');
    this._focused = visible;
    if (visible && this._active === null) this._active = 0;
  }

  _onBlur() {
    this._focused = false;
    this._active = null;
  }

  _onPointerMove(event) {
    const n = this._count();
    if (!n) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const fraction = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
    const index = n > 1 ? Math.round(Math.min(1, Math.max(0, fraction)) * (n - 1)) : 0;
    this._active = index;
  }

  _onPointerLeave(event) {
    // A touch tap has no hover: its position stays until the next tap or blur.
    if (event.pointerType === 'touch') return;
    // Keep the keyboard position while the plot still has keyboard focus.
    if (!this._focused) this._active = null;
  }

  _onKeyDown(event) {
    const n = this._count();
    if (!n) return;
    const current = this._active ?? 0;
    const targets = {ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: n - 1};
    if (!(event.key in targets)) return;
    event.preventDefault();
    this._active = Math.min(n - 1, Math.max(0, targets[event.key]));
  }

  render() {
    const dates = (Array.isArray(this.dates) ? this.dates : []).map((date) => String(date));
    const n = dates.length;
    if (!n) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }

    const series = (Array.isArray(this.series) ? this.series : [])
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        label: String(item.label ?? ''),
        tone: item.tone || 'series-1',
        area: Boolean(item.area),
        values: Array.from({length: n}, (_, i) => finiteOrNull(item.values?.[i]))
      }));
    const strip =
      this.strip && typeof this.strip === 'object'
        ? {
            label: String(this.strip.label ?? ''),
            tone: this.strip.tone || 'error',
            valueLabel: String(this.strip.valueLabel ?? this.strip.label ?? ''),
            values: Array.from({length: n}, (_, i) => finiteOrNull(this.strip.values?.[i]))
          }
        : null;

    // Y scale from zero to the last nice tick at or above yMax and the largest value.
    const largest = Math.max(0, ...series.flatMap((item) => item.values.filter((v) => v !== null)));
    // yMax is a minimum top: data above it always fits.
    const ceiling = Math.max(Number.isFinite(this.yMax) && this.yMax > 0 ? this.yMax : 0, largest);
    const ticks = niceTicks(ceiling > 0 ? ceiling : 1, Math.max(1, Math.trunc(this.yTicks) || 4));
    const top = ticks.at(-1) > 0 ? ticks.at(-1) : 1;
    const xs = linearScale([0, n - 1], [0, W]);
    const ys = linearScale([0, top], [H, 0]);
    const xPct = (i) => (n > 1 ? (i / (n - 1)) * 100 : 50);
    const yPct = (v) => Math.min(100, Math.max(0, (1 - v / top) * 100));

    const pathFor = (values) => {
      let d = '';
      let pen = false;
      values.forEach((v, i) => {
        if (v === null) {
          pen = false;
          return;
        }
        d += `${pen ? 'L' : 'M'}${round(xs(i))} ${round(ys(v))} `;
        pen = true;
      });
      return d.trim();
    };
    const areaFor = (values) => {
      const points = values.map((v, i) => (v === null ? null : [round(xs(i)), round(ys(v))])).filter(Boolean);
      if (!points.length) return '';
      const body = points.map(([px, py], k) => `${k ? 'L' : 'M'}${px} ${py} `).join('');
      return `${body}L${points.at(-1)[0]} ${H} L${points[0][0]} ${H} Z`;
    };

    const first = series[0]?.values.filter((v) => v !== null) ?? [];
    const average = first.length ? first.reduce((sum, v) => sum + v, 0) / first.length : null;
    const showAverage = this.average && average !== null;

    // A series with one finite value has no line segment, so it gets a dot where the value sits.
    const solo = series.flatMap((item) => {
      const present = item.values.map((v, index) => ({v, index})).filter((p) => p.v !== null);
      return present.length === 1 ? [{index: present[0].index, value: present[0].v, tone: item.tone}] : [];
    });

    const active = this._active !== null && this._active < n ? this._active : null;
    const flip = active !== null && n > 1 && active / (n - 1) > 0.6;
    const name = this.label || i18n.getMessage('Trend chart');
    const valueText = (v) => formatValue(v, this.format);
    const stripMax = Math.max(1, ...(strip?.values.filter((v) => v !== null) ?? []));
    const xIndices = labelIndices(n, this.xLabelCount);
    const widest = ticks.map((t) => valueText(t)).reduce((a, b) => (b.length > a.length ? b : a), '');

    // The plot is a labelled, keyboard-driven group that reads one date at a time (arrow keys).
    /* eslint-disable @servicenow/aiux-a11y/no-noninteractive-tabindex */
    return html`<div class="chart">
      <div class="yaxis">
        <span class="sizer" aria-hidden="true">${widest}</span>
        ${ticks.map(
          (t) => html`<span class="tick" title=${valueText(t)} style=${styleMap({top: `${yPct(t)}%`})}>${valueText(t)}</span>`
        )}
      </div>
      <div class="plot-wrap" @pointerleave=${this._onPointerLeave}>
        <svg class="plot-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          ${ticks.map((t) => svg`<line class="grid-line" x1="0" x2="${W}" y1="${round(ys(t))}" y2="${round(ys(t))}" vector-effect="non-scaling-stroke"></line>`)}
          ${showAverage
            ? svg`<line class="average-line" x1="0" x2="${W}" y1="${round(ys(average))}" y2="${round(ys(average))}" vector-effect="non-scaling-stroke"></line>`
            : nothing}
          <line class="axis-line" x1="0" x2="${W}" y1="${H}" y2="${H}" vector-effect="non-scaling-stroke"></line>
          ${series.map(
            (item) => svg`${
              item.area
                ? svg`<path class="area" d="${areaFor(item.values)}" style=${styleMap({fill: markTone(item.tone)})}></path>`
                : nothing
            }<path class="line" d="${pathFor(item.values)}" style=${styleMap({stroke: markTone(item.tone)})} vector-effect="non-scaling-stroke"></path>`
          )}
        </svg>
        <div
          class="plot"
          role="group"
          tabindex="0"
          aria-label=${name}
          @focus=${this._onFocus}
          @blur=${this._onBlur}
          @keydown=${this._onKeyDown}
          @pointermove=${this._onPointerMove}
          @pointerdown=${this._onPointerMove}
        ></div>
        ${solo.map(
          (item) => html`<span
            class="solo"
            aria-hidden="true"
            style=${styleMap({
              insetInlineStart: `${xPct(item.index)}%`,
              top: `${yPct(item.value)}%`,
              background: markTone(item.tone)
            })}
          ></span>`
        )}
        ${active === null
          ? nothing
          : html`
              <div class="crosshair" aria-hidden="true" style=${styleMap({insetInlineStart: `${xPct(active)}%`})}></div>
              ${series.map((item) =>
                item.values[active] === null
                  ? nothing
                  : html`<span
                      class="dot"
                      aria-hidden="true"
                      style=${styleMap({
                        insetInlineStart: `${xPct(active)}%`,
                        top: `${yPct(item.values[active])}%`,
                        background: markTone(item.tone)
                      })}
                    ></span>`
              )}
              <div
                class="tip"
                aria-hidden="true"
                style=${styleMap({
                  insetInlineStart: `${xPct(active)}%`,
                  transform: flip ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)'
                })}
              >
                <span class="tip-date">${formatValue(dates[active], 'date')}</span>
                ${series.map(
                  (item) => html`<span class="tip-row">
                    <span class="tip-swatch" style=${styleMap({background: markTone(item.tone)})}></span>
                    <span>${item.label}</span>
                    <span class="tip-value">${valueText(item.values[active])}</span>
                  </span>`
                )}
                ${strip
                  ? html`<span class="tip-row">
                      <span class="tip-swatch" style=${styleMap({background: markTone(strip.tone)})}></span>
                      <span>${strip.valueLabel}</span>
                      <span class="tip-value">${valueText(strip.values[active])}</span>
                    </span>`
                  : nothing}
              </div>
            `}
      </div>
      ${strip
        ? html`<span class="strip-label" title=${strip.label}>${strip.label}</span>
            <div class="strip" aria-hidden="true">
              ${strip.values.map((v, i) => {
                const height = v === null ? 0 : Math.max(4, clampPct(v, stripMax));
                const title = i18n.getMessage('{0}: {1} {2}', [formatValue(dates[i], 'date'), v === null ? '—' : valueText(v), strip.valueLabel]);
                return html`<span
                  class="strip-bar"
                  title=${title}
                  style=${styleMap({
                    height: `${height}%`,
                    background: markTone(strip.tone),
                    opacity: v === 0 ? '0.25' : '1'
                  })}
                ></span>`;
              })}
            </div>`
        : nothing}
      <span></span>
      <div class="xlabels">
        ${xIndices.map((i) => html`<span class="xlabel" title=${formatValue(dates[i], 'date')}>${shortDate(dates[i])}</span>`)}
      </div>
    </div>
    <p class="readout" role="status">
      ${active === null
        ? html`<span>${i18n.getMessage('Hover or focus the chart for exact values.')}</span>`
        : html`<span class="readout-date">${formatValue(dates[active], 'date')}</span>
            ${series.map(
              (item) =>
                html`<span>${i18n.getMessage('{0}: {1}', [item.label, valueText(item.values[active])])}</span>`
            )}
            ${strip
              ? html`<span>${i18n.getMessage('{0}: {1}', [strip.valueLabel, valueText(strip.values[active])])}</span>`
              : nothing}`}
    </p>`;
    /* eslint-enable @servicenow/aiux-a11y/no-noninteractive-tabindex */
  }
}
