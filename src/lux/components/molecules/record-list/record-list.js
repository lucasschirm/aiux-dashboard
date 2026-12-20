import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import {splitHighlight} from '../../shared/highlight.js';
import {safeHref} from '../../shared/url.js';
import '../../atoms/status-badge/status-badge.js';
import '../../atoms/status-dot/status-dot.js';
import '../../atoms/sparkline/sparkline.js';
import '../view-state/view-state.js';

// Focus ring for the row link and action. The platform sheet's shadow-root
// fallback has no --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

// Data dates arrive as ISO strings and are formatted here. Other strings are shown as given.
function displayDate(value, format) {
  if (typeof value === 'string' && ISO_DATE.test(value)) return formatValue(value, format);
  return value ?? '';
}

/**
 * Mobile record list: one full-width row per record with a title (two lines
 * at most), meta lines and optional stats with a trend line. The row's title
 * link or button covers the whole row; the trailing action sits above it.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-record-list')
export default class RecordList extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Rows: id, title, optional href, lines, tone, badge, time, stats and trend')})
  items = [];

  @property({type: String, description: i18n.getMessage('Leading marker: dot, badge or none')})
  leading = 'none';

  @property({type: String, description: i18n.getMessage('Trailing control: chevron, action or none')})
  trailing = 'chevron';

  @property({type: String, attribute: 'action-label', description: i18n.getMessage('Label of the trailing action button')})
  actionLabel = '';

  @property({type: String, description: i18n.getMessage('Text to mark in titles and lines; the first match in each is highlighted')})
  highlight = '';

  @property({type: String, description: i18n.getMessage('Accessible name of the list')})
  label = '';

  @property({type: Boolean, attribute: false, description: i18n.getMessage('Set by the parent as a property: true makes titles buttons that select the row; false leaves plain text or links')})
  selectable = true;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* The container is the inner root so the @container rule below can query it. The fallback keeps the host
       from collapsing in a shrink-to-fit parent. */
    .root {
      min-width: 0;
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
    }
    .list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
      padding: 14px 0;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .lead {
      display: flex;
      flex: none;
      min-width: 0;
      padding-top: 6px;
    }
    .lead.dot {
      width: 12px;
    }
    .lead.badge {
      width: 96px;
      padding-top: 2px;
    }
    /* Below 40rem the badge takes its own first line, so every row's title starts at the same x
       (as the mobile boards show: badge, then title and lines). It stays a fixed column at tablet and desktop. */
    @container (max-width: 39.99rem) {
      .row:has(> .lead.badge) {
        flex-wrap: wrap;
        row-gap: 6px;
      }
      .lead.badge {
        width: 100%;
        padding-top: 0;
      }

      .lead.badge:empty {
        display: none;
      }
    }
    .main {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    /* Two-line clamp; the full title is in the control's title attribute. */
    .title {
      display: block;
      min-width: 0;
      width: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      color: var(--color-text-primary);
      font: inherit;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      text-align: start;
      text-decoration: none;
      cursor: pointer;
    }
    .title.plain {
      cursor: auto;
    }
    a.title:hover {
      text-decoration: underline;
    }
    .clamp {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      overflow-wrap: anywhere;
    }
    /* The title control's ::after covers the row, so a click anywhere on it selects the record. */
    .title.control::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .line {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    mark {
      border-radius: 2px;
      background: color-mix(in oklab, var(--color-primary) 22%, transparent);
      color: var(--color-text-primary);
    }
    .metrics {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      margin-top: 4px;
    }
    .stats {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }
    .stat {
      display: flex;
      flex-direction: column;
    }
    .stat-label {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
    }
    .stat-value {
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .spark {
      display: block;
      width: 72px;
      flex: none;
    }
    .side {
      flex: none;
      display: flex;
      align-items: center;
      gap: 8px;
      align-self: center;
    }
    .time {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      white-space: nowrap;
    }
    .chevron {
      display: inline-flex;
      color: var(--color-text-tertiary);
    }
    :dir(rtl) .chevron {
      transform: scaleX(-1);
    }
    .action {
      position: relative;
      z-index: 1;
    }
    @media (max-width: 39.99rem) {
      .action {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      mark {
        background: Mark;
        color: MarkText;
      }
      .action {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  render() {
    const items = (Array.isArray(this.items) ? this.items : []).filter((item) => item && typeof item === 'object');
    if (items.length === 0) {
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state state="empty"></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    return html`<div class="root"><ul class="list" aria-label=${this.label || nothing}>
      ${items.map((item) => this.renderRow(item))}
    </ul></div>`;
  }

  renderRow(item) {
    const title = String(item.title ?? '');
    const href = safeHref(item.href);
    const select = () => emit(this, 'dbp-record-list:select', {id: item.id});
    const label = html`<span class="clamp">${this.highlighted(title)}</span>`;
    // Only an interactive list gets buttons. Otherwise the title is text, or a link when the row has one, so Tab does not stop on dead controls.
    let control;
    if (this.selectable) {
      control = href
        ? html`<a class="title control ${FOCUS_RING}" href=${href} title=${title} @click=${select}>${label}</a>`
        : html`<button type="button" class="title control ${FOCUS_RING}" title=${title} @click=${select}>${label}</button>`;
    } else {
      control = href
        ? html`<a class="title control ${FOCUS_RING}" href=${href} title=${title}>${label}</a>`
        : html`<span class="title plain" title=${title}>${label}</span>`;
    }
    return html`<li class="row">
      ${this.renderLeading(item)}
      <div class="main">
        ${control}
        ${(item.lines ?? []).filter(Boolean).map((line) => html`<span class="line">${this.highlighted(String(line))}</span>`)}
        ${this.renderMetrics(item)}
      </div>
      ${this.renderSide(item, title)}
    </li>`;
  }

  renderLeading(item) {
    if (this.leading === 'dot') {
      return html`<span class="lead dot"><x-2350307-dashboar-dashboard-boilerplate-status-dot tone=${item.tone ?? 'neutral'} label=${item.badge?.label ?? ''}></x-2350307-dashboar-dashboard-boilerplate-status-dot></span>`;
    }
    if (this.leading === 'badge') {
      // The slot keeps its width when a row has no badge, so titles stay aligned.
      const badge = item.badge
        ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${item.badge.tone ?? 'neutral'} label=${item.badge.label ?? ''} size="sm"></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
        : nothing;
      return html`<span class="lead badge">${badge}</span>`;
    }
    return nothing;
  }

  renderMetrics(item) {
    const stats = Array.isArray(item.stats) && item.stats.length
      ? html`<span class="stats">${item.stats.map((stat) => html`<span class="stat">
          <span class="stat-label">${stat.label ?? ''}</span>
          <span class="stat-value">${formatValue(stat.valueText)}</span>
        </span>`)}</span>`
      : nothing;
    const trend = Array.isArray(item.trend) && item.trend.length
      ? html`<x-2350307-dashboar-dashboard-boilerplate-sparkline class="spark" .values=${item.trend}></x-2350307-dashboar-dashboard-boilerplate-sparkline>`
      : nothing;
    if (stats === nothing && trend === nothing) {
      return nothing;
    }
    return html`<span class="metrics">${stats}${trend}</span>`;
  }

  renderSide(item, title) {
    const time = item.time ? html`<span class="time">${displayDate(item.time, 'datetime')}</span>` : nothing;
    let trailing = nothing;
    if (this.trailing === 'chevron') {
      trailing = html`<span class="chevron">${icon({name: 'chevron-right', size: 'sm'})}</span>`;
    } else if (this.trailing === 'action' && this.actionLabel) {
      trailing = html`<button
        type="button"
        class="action aiux-btn aiux-btn-sm aiux-btn-ghost ${FOCUS_RING}"
        aria-label=${i18n.getMessage('{0}: {1}', [this.actionLabel, title])}
        @click=${() => emit(this, 'dbp-record-list:action', {id: item.id})}
      >${this.actionLabel}</button>`;
    }
    if (time === nothing && trailing === nothing) {
      return nothing;
    }
    return html`<div class="side">${time}${trailing}</div>`;
  }

  highlighted(text) {
    return splitHighlight(text, this.highlight).map((part) => (part.hit ? html`<mark>${part.text}</mark>` : part.text));
  }
}
