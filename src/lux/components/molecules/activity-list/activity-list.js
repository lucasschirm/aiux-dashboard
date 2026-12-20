import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {toneVar} from '../../shared/dataviz.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import {safeHref} from '../../shared/url.js';
import '../../atoms/status-badge/status-badge.js';
import '../view-state/view-state.js';

// Focus ring for links and buttons. The platform sheet's shadow-root fallback
// has no --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';
const VARIANTS = ['attention', 'recent', 'timeline'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Data dates arrive as ISO strings and are formatted here. Other strings, such
// as "Dec 14", are shown as given.
function displayDate(value, format) {
  if (typeof value === 'string' && ISO_DATE.test(value)) return formatValue(value, format);
  return value ?? '';
}

// A time from today shows its time only. Another day adds its date, and another
// year adds the year too. "Today" and "this year" are in the user's time zone. A
// date-only value has no time, so it shows its day.
function displayTime(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return value ?? '';
  if (DATE_ONLY.test(value)) return formatValue(value, 'date');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatValue(value, 'time');
  const now = new Date();
  if (formatValue(date, 'date') === formatValue(now, 'date')) return formatValue(date, 'time');
  return formatValue(date, date.getFullYear() === now.getFullYear() ? 'datetime' : 'datetime-year');
}

/**
 * List of recent or attention-worthy activity. `attention` shows a tone icon
 * tile with an action; `recent` shows a linked title with a status badge and
 * time; `timeline` shows a date column. Rows are separated by a top border.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-activity-list')
export default class ActivityList extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Rows: id, title, optional href, meta, time, badge, icon, action and date')})
  items = [];

  @property({type: String, description: i18n.getMessage('Layout: attention, recent or timeline')})
  variant = 'recent';

  @property({type: String, description: i18n.getMessage('Accessible name of the list')})
  label = '';

  @property({type: String, attribute: 'empty-text', description: i18n.getMessage('Heading shown when there are no rows; empty uses the default')})
  emptyText = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
      padding: 12px 0;
      border-top: 1px solid var(--color-border-subtle);
    }
    .main {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .row.attention .main {
      flex-basis: 200px;
    }
    .title {
      display: block;
      min-width: 0;
      max-width: 100%;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
      text-decoration: none;
    }
    /* Recent rows truncate to one line; the full title is in the title attribute. */
    .row.recent .title {
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    a.title:hover {
      text-decoration: underline;
    }
    /* A recent or timeline row is one link: the title link covers the whole row. */
    .title.stretch::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .meta {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .side {
      flex: none;
      max-width: 100%;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      align-self: center;
    }
    /* A date-and-time label may wrap at its space rather than push the row wider. */
    /* Below 40rem the badge and time take a line of their own under the title, so the title keeps the full row width. */
    @media (max-width: 39.99rem) {
      .side {
        flex: 1 1 100%;
        justify-content: flex-start;
      }
    }
    .time {
      max-width: 100%;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .date {
      flex: none;
      width: 48px;
      padding-top: 1px;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .tile {
      display: grid;
      place-items: center;
      flex: none;
      width: 30px;
      height: 30px;
      border-radius: 9px;
    }
    /* Above the stretched row link, so the action stays its own target. */
    .action {
      position: relative;
      z-index: 1;
      flex: none;
      align-self: center;
      margin-inline-start: auto;
    }
    @media (max-width: 39.99rem) {
      .action {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .action {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  render() {
    const items = (Array.isArray(this.items) ? this.items : []).filter((item) => item && typeof item === 'object');
    if (items.length === 0) {
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state state="empty" heading=${this.emptyText}></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    const variant = VARIANTS.includes(this.variant) ? this.variant : 'recent';
    return html`<ul class="list" aria-label=${this.label || nothing}>
      ${items.map((item) => this.renderRow(item, variant))}
    </ul>`;
  }

  renderRow(item, variant) {
    if (variant === 'attention') {
      return this.renderAttention(item);
    }
    const title = String(item.title ?? '');
    const href = safeHref(item.href);
    const titleNode = href
      ? html`<a class="title stretch ${FOCUS_RING}" href=${href} title=${title}>${title}</a>`
      : html`<span class="title" title=${title}>${title}</span>`;
    const meta = item.meta ? html`<span class="meta">${item.meta}</span>` : nothing;
    if (variant === 'timeline') {
      return html`<li class="row dated">
        <span class="date">${displayDate(item.date, 'date')}</span>
        <div class="main">${titleNode}${meta}</div>
      </li>`;
    }
    const badge = item.badge
      ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${item.badge.tone ?? 'neutral'} label=${item.badge.label ?? ''} size="sm"></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
      : nothing;
    const time = item.time ? html`<span class="time">${displayTime(item.time)}</span>` : nothing;
    return html`<li class="row recent">
      <div class="main">${titleNode}${meta}</div>
      <div class="side">${badge}${time}</div>
    </li>`;
  }

  renderAttention(item) {
    const title = String(item.title ?? '');
    const tile = item.icon?.name
      ? html`<span class="tile" style=${styleMap(this.tileStyle(item.icon.tone))}>${icon({name: item.icon.name, size: 'sm'})}</span>`
      : nothing;
    const meta = item.meta ? html`<span class="meta">${item.meta}</span>` : nothing;
    return html`<li class="row attention">
      ${tile}
      <div class="main"><span class="title" title=${title}>${title}</span>${meta}</div>
      ${this.renderAction(item)}
    </li>`;
  }

  renderAction(item) {
    const action = item.action;
    if (!action?.label) {
      return nothing;
    }
    // A safe href makes a link; otherwise the action is a button that emits its id.
    const href = safeHref(action.href);
    if (href) {
      return html`<a class="action aiux-btn aiux-btn-sm ${FOCUS_RING}" href=${href}>${action.label}</a>`;
    }
    return html`<button
      type="button"
      class="action aiux-btn aiux-btn-sm ${FOCUS_RING}"
      @click=${() => emit(this, 'dbp-activity-list:action', {id: action.id ?? item.id})}
    >${action.label}</button>`;
  }

  tileStyle(tone) {
    const colour = toneVar(tone);
    return {
      background: `color-mix(in oklab, ${colour} 14%, var(--color-base-100))`,
      color: colour
    };
  }
}
