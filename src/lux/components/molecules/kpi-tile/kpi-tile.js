import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {datavizTokens, markTone, toneVar} from '../../shared/dataviz.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import {safeHref} from '../../shared/url.js';
import '../../atoms/delta-indicator/delta-indicator.js';
import '../../atoms/progress-meter/progress-meter.js';
import '../../atoms/score-ring/score-ring.js';
import '../../atoms/sparkline/sparkline.js';
import '../../atoms/status-tracker/status-tracker.js';
import '../help-popover/help-popover.js';

// Focus ring for the link. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

// A numeric attribute ("1822") becomes a number so it is formatted with
// thousands separators; any other text is shown as written.
const valueFromAttribute = (text) => {
  if (text === null || text.trim() === '') return text;
  const number = Number(text);
  return Number.isFinite(number) ? number : text;
};

/**
 * KPI card: one headline value with its change, an optional visual (trend,
 * target, score, tracker or period comparison), a footer line and a link.
 * Non-ready states keep the title and replace the value with a placeholder.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-kpi-tile')
export default class KpiTile extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Metric name shown above the value')})
  label = '';

  @property({converter: {fromAttribute: valueFromAttribute}, description: i18n.getMessage('Raw number or preformatted text; null shows an em dash')})
  value = null;

  @property({type: String, description: i18n.getMessage('Format: number, integer, percent, points, currency, compact or duration')})
  format = 'number';

  @property({type: String, attribute: 'value-text', description: i18n.getMessage('Preformatted value shown instead of the value')})
  valueText = '';

  @property({type: String, attribute: 'value-tone', description: i18n.getMessage('Tone colour of the value: success, warning, serious, error, info or primary')})
  valueTone = '';

  @property({type: Object, description: i18n.getMessage('Change: {value, format, valueText, direction, sentiment, comparison}')})
  delta = null;

  @property({type: String, description: i18n.getMessage('Line under the value')})
  sub = '';

  @property({type: Object, description: i18n.getMessage('Footer link: {label, href}')})
  link = null;

  @property({type: Object, description: i18n.getMessage('Help popover: {heading, body, linkLabel, href}')})
  help = null;

  @property({type: String, description: i18n.getMessage('Visual: none, sparkline, target, score, tracker or comparison')})
  visual = 'none';

  @property({type: Array, description: i18n.getMessage('Numbers for the sparkline, left to right')})
  trend = [];

  @property({type: String, attribute: 'trend-tone', description: i18n.getMessage('Colour of the sparkline: series-1 to series-8, critical or muted')})
  trendTone = '';

  @property({type: Object, description: i18n.getMessage('Target visual: {value, max, target, label, valueText}')})
  target = null;

  @property({type: Object, description: i18n.getMessage('Score visual: {value, caption}')})
  score = null;

  @property({type: Array, description: i18n.getMessage('Tracker segments as {tone, title} objects')})
  segments = [];

  @property({type: Object, description: i18n.getMessage('Comparison visual: {current, previous, currentLabel, previousLabel, format}')})
  comparison = null;

  @property({type: String, description: i18n.getMessage('Top accent tone; empty draws no accent')})
  accent = '';

  @property({type: String, description: i18n.getMessage('Size: default or compact (strip)')})
  size = 'default';

  @property({type: String, description: i18n.getMessage('Data state: ready, loading or error')})
  state = 'ready';

  static styles = [datavizTokens, css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
      padding: 16px;
      background: var(--color-base-100);
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
      box-shadow: var(--shadow-sm);
    }
    .card.compact {
      gap: 4px;
      padding: 12px 14px;
    }
    /* Below 40rem the help button's 44px hit area overlaps the tile's end padding, giving the label the width
       of a 24px icon rather than a 44px box, so short labels such as "Conversations" stay whole. */
    @media (max-width: 39.99rem) {
      .head > x-2350307-dashboar-dashboard-boilerplate-help-popover {
        margin-inline-end: -10px;
        margin-block-start: -10px;
      }
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    .title {
      flex: 1 1 auto;
      min-width: 0;
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      font-weight: 500;
      color: var(--color-text-secondary);
      /* Two-line clamp: a long label wraps between words and is cut after the second line; the title attribute has
         the full text. Only a single word wider than the whole label breaks inside the word. */
      white-space: normal;
      overflow-wrap: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    .value {
      min-width: 0;
      font-size: 28px;
      line-height: 34px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .compact .value {
      font-size: 24px;
      line-height: 30px;
    }
    .visual {
      display: block;
      min-width: 0;
    }
    .score-row {
      display: flex;
      align-items: center;
      gap: 16px;
      min-width: 0;
    }
    .score-text {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      min-width: 0;
    }
    .score-caption {
      min-width: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .comparison {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .cmp-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-secondary);
    }
    .cmp-label {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .cmp-value {
      flex: none;
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    .sub {
      min-width: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .link {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-height: 24px;
      max-width: 100%;
      font-size: 12px;
      font-weight: 600;
      color: var(--color-primary);
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .link:hover {
      text-decoration: underline;
    }
    /* 44px hit area below the 40rem viewport breakpoint (the device, never the tile width). */
    @media (max-width: 39.99rem) {
      .link {
        min-height: 44px;
      }
    }
    .skel {
      display: block;
      height: 12px;
      border-radius: 6px;
      background: var(--color-base-300);
    }
    .skel.value {
      width: 50%;
      height: 28px;
    }
    .skel.visual {
      width: 100%;
      height: 36px;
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
      .skel {
        forced-color-adjust: none;
        background: CanvasText;
      }
      .link {
        color: LinkText;
      }
    }
  `];

  _onLink() {
    emit(this, 'dbp-kpi-tile:link', {href: safeHref(this.link?.href)});
  }

  _renderVisual() {
    switch (this.visual) {
      case 'sparkline':
        return html`<x-2350307-dashboar-dashboard-boilerplate-sparkline
          class="visual"
          .values=${Array.isArray(this.trend) ? this.trend : []}
          .area=${true}
          .tone=${this.trendTone || 'series-1'}
          .label=${this.label ? i18n.getMessage('{0} trend', [this.label]) : ''}
        ></x-2350307-dashboar-dashboard-boilerplate-sparkline>`;
      case 'target': {
        const t = this.target ?? {};
        const target = Number.isFinite(t.target) ? t.target : null;
        return html`<x-2350307-dashboar-dashboard-boilerplate-progress-meter
          class="visual"
          .value=${t.value ?? null}
          .max=${t.max ?? 100}
          .target=${target}
          .label=${t.label || ''}
          .caption=${t.label || ''}
          .valueText=${t.valueText || ''}
        ></x-2350307-dashboar-dashboard-boilerplate-progress-meter>`;
      }
      case 'tracker':
        return html`<x-2350307-dashboar-dashboard-boilerplate-status-tracker
          class="visual"
          .segments=${Array.isArray(this.segments) ? this.segments : []}
          .label=${this.label}
        ></x-2350307-dashboar-dashboard-boilerplate-status-tracker>`;
      case 'comparison':
        return this._renderComparison();
      default:
        return nothing;
    }
  }

  // The ring carries the score: it is the only number shown, and its own
  // accessible name ("82 out of 100") announces it. The caption and change sit
  // beside the ring, not under it.
  _renderScore(delta) {
    const s = this.score ?? {};
    return html`<div class="score-row">
      <x-2350307-dashboar-dashboard-boilerplate-score-ring
        class="visual"
        size="sm"
        .value=${s.value ?? null}
      ></x-2350307-dashboar-dashboard-boilerplate-score-ring>
      <div class="score-text">
        ${s.caption ? html`<span class="score-caption">${s.caption}</span>` : nothing}
        ${delta}
      </div>
    </div>`;
  }

  // Two bars on one scale: the larger value fills the track, the other is
  // proportional. Each bar has its text value beside it, so no colour is needed.
  _renderComparison() {
    const c = this.comparison ?? {};
    const format = c.format || this.format;
    const current = Number.isFinite(c.current) ? c.current : null;
    const previous = Number.isFinite(c.previous) ? c.previous : null;
    const max = Math.max(current ?? 0, previous ?? 0);
    const rows = [
      {label: c.currentLabel || '', value: current, tone: 'primary'},
      {label: c.previousLabel || '', value: previous, tone: 'muted'}
    ];
    return html`<div class="comparison visual">
      ${rows.map((row) => {
        const text = formatValue(row.value, format);
        return html`<div>
          <div class="cmp-row">
            <span class="cmp-label">${row.label}</span>
            <span class="cmp-value">${text}</span>
          </div>
          <x-2350307-dashboar-dashboard-boilerplate-progress-meter
            size="sm"
            .value=${row.value ?? 0}
            .max=${max}
            .tone=${row.tone}
            .label=${row.label}
            .valueText=${text}
          ></x-2350307-dashboar-dashboard-boilerplate-progress-meter>
        </div>`;
      })}
    </div>`;
  }

  render() {
    const state = this.state === 'loading' || this.state === 'error' ? this.state : 'ready';
    const compact = this.size === 'compact';
    const shown = this.valueText || formatValue(this.value, this.format);
    const link = this.link ?? {};
    const href = safeHref(link.href);
    const helpText = this.label
      ? i18n.getMessage('{0}: how this is calculated', [this.label])
      : i18n.getMessage('Help');
    const help = this.help
      ? html`<x-2350307-dashboar-dashboard-boilerplate-help-popover
          .heading=${this.help.heading || this.label}
          .body=${this.help.body || ''}
          .linkLabel=${this.help.linkLabel || ''}
          .href=${this.help.href || ''}
          .triggerLabel=${helpText}
        ></x-2350307-dashboar-dashboard-boilerplate-help-popover>`
      : nothing;
    const accent = this.accent ? {borderTopWidth: '3px', borderTopColor: markTone(this.accent)} : {};
    const cardClasses = classMap({card: true, 'aiux-card': true, compact});
    const valueStyle = this.valueTone ? styleMap({color: toneVar(this.valueTone)}) : nothing;

    if (state === 'loading') {
      return html`<article class=${cardClasses} style=${styleMap(accent)} aria-busy="true">
        <div class="head">
          <h2 class="title" title=${this.label || nothing}>${this.label}</h2>
          ${help}
        </div>
        <span class="sr-only" role="status">${i18n.getMessage('Loading')}</span>
        <span class="skel value" aria-hidden="true"></span>
        ${this.visual === 'none' ? nothing : html`<span class="skel visual" aria-hidden="true"></span>`}
        <span class="skel" aria-hidden="true"></span>
      </article>`;
    }

    if (state === 'error') {
      return html`<article class=${cardClasses} style=${styleMap(accent)}>
        <div class="head">
          <h2 class="title" title=${this.label || nothing}>${this.label}</h2>
          ${help}
        </div>
        <div class="row">
          <span class="value" aria-hidden="true">—</span>
          <span class="sr-only">${i18n.getMessage('Unavailable')}</span>
        </div>
        ${this.sub ? html`<span class="sub">${this.sub}</span>` : nothing}
      </article>`;
    }

    const delta = this.delta
      ? html`<x-2350307-dashboar-dashboard-boilerplate-delta-indicator
          .value=${this.delta.value ?? null}
          .format=${this.delta.format || 'percent'}
          .valueText=${this.delta.valueText || ''}
          .direction=${this.delta.direction || 'flat'}
          .sentiment=${this.delta.sentiment || 'neutral'}
          .comparison=${this.delta.comparison || ''}
        ></x-2350307-dashboar-dashboard-boilerplate-delta-indicator>`
      : nothing;
    const footLink = link.label
      ? href
        ? html`<a
            class=${`link ${FOCUS_RING}`}
            href=${href}
            title=${link.label}
            @click=${this._onLink}
            >${link.label}${icon({name: 'chevron-right', size: 'xs'})}</a
          >`
        : html`<span class="link">${link.label}</span>`
      : nothing;

    const body =
      this.visual === 'score'
        ? this._renderScore(delta)
        : html`<div class="row">
              <span class="value" style=${valueStyle}>${shown}</span>
              ${delta}
            </div>
            ${this._renderVisual()}`;

    return html`<article class=${cardClasses} style=${styleMap(accent)}>
      <div class="head">
        <h2 class="title" title=${this.label || nothing}>${this.label}</h2>
        ${help}
      </div>
      ${body}
      ${this.sub || footLink !== nothing
        ? html`<div class="foot">
            ${this.sub ? html`<span class="sub" title=${this.sub}>${this.sub}</span>` : nothing}
            ${footLink}
          </div>`
        : nothing}
    </article>`;
  }
}
