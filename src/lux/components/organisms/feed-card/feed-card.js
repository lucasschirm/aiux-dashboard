import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {SERIES, datavizTokens} from '../../shared/dataviz.js';
import {formatValue, ISO_DATE_ONLY} from '../../shared/format.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';
import '../../atoms/status-badge/status-badge.js';
import '../../atoms/share-bar/share-bar.js';

const TYPE_TONE = {Action: 'primary'};

// Whole numbers stay whole ("60"); fractions keep one decimal ("60.4").
const num = (value) => formatValue(value, 'number', {digits: 1});
const times = (value, factor) => (Number.isFinite(value) ? value * factor : null);

// A date-only ISO value ("2026-12-19") is shown as its calendar day. A date-only value that is not a real date
// ("2026-13-45") formats as a dash, so the raw text is shown instead. Other text is shown as given.
const displayDue = (due) => {
  if (typeof due !== 'string' || !ISO_DATE_ONLY.test(due)) return due;
  const text = formatValue(due, 'date-short');
  return text === '—' ? due : text;
};

/**
 * One ranked feed item. The front shows the badges, rank and score, title,
 * reference, description and the "Why this card?" toggle. The back shows the
 * score breakdown. Flipping swaps the face; focus moves to the face's toggle
 * and returns to "Why this card?" when the card flips back.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-feed-card')
export default class FeedCard extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Feed item as {id, title, type, priority, ref, isNew, description, source, due, rank, scores, intentNote, href}; due is an ISO date (2026-12-19, shown as its calendar day) or text shown as given')})
  item = null;

  @property({type: Boolean, description: i18n.getMessage('Show the scoring detail face')})
  flipped = false;

  // Where focus goes after a user flip: the new toggle, by element id.
  _pendingFocus = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
        max-width: 100%;
      }
      .card {
        display: flex;
        flex-direction: column;
        min-height: 300px;
        min-width: 0;
        box-shadow: none;
      }
      .face {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
        padding: 18px;
        animation: face-in var(--duration-sm) linear;
      }
      .back {
        background: var(--color-base-200);
        border-radius: inherit;
      }
      @keyframes face-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .face {
          animation: none;
        }
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        min-width: 0;
      }
      .badges,
      .meta,
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        min-width: 0;
      }
      .rank {
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--color-text-tertiary);
      }
      .title {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
        overflow-wrap: anywhere;
        color: var(--color-text-primary);
      }
      .back-title {
        margin: 0;
        font-size: 13px;
        font-weight: 600;
        line-height: 18px;
        color: var(--color-text-primary);
      }
      /* A soft mono pill that grows with its text, so a long reference wraps inside it. */
      .ref {
        display: inline-flex;
        align-items: center;
        max-width: 100%;
        height: auto;
        min-height: 20px;
        padding: 2px 8px;
        overflow-wrap: anywhere;
        white-space: normal;
        line-height: 16px;
        text-align: start;
        border: 1px solid var(--color-border-subtle);
        border-radius: 999px;
        background: var(--color-base-200);
        color: var(--color-text-primary);
        font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 11px;
      }
      .desc {
        margin: 0;
        font-size: 13px;
        line-height: 18px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }
      .caption {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }
      .actions {
        align-items: center;
        justify-content: space-between;
        margin-top: auto;
      }
      .note {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--color-text-secondary);
      }
      .empty {
        margin: 0;
        padding: 18px;
        font-size: 13px;
        color: var(--color-text-secondary);
      }
      .share {
        min-width: 0;
      }
      table {
        width: 100%;
        min-width: 0;
        border-collapse: collapse;
        font-size: 12px;
        line-height: 16px;
      }
      th,
      td {
        padding: 4px 0;
        text-align: start;
        vertical-align: top;
      }
      th {
        font-weight: 400;
        color: var(--color-text-primary);
      }
      .basis {
        color: var(--color-text-tertiary);
        overflow-wrap: anywhere;
      }
      .points {
        font-weight: 600;
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
      .total th,
      .total td {
        font-weight: 600;
      }
      .total .points {
        text-align: end;
      }
      .swatch {
        display: inline-block;
        width: 8px;
        height: 8px;
        margin-inline-end: 6px;
        border-radius: 2px;
      }
      .neg {
        color: var(--color-error);
      }
      .pos {
        color: var(--color-success);
      }
      .link,
      .flip,
      .back-btn {
        min-width: 0;
      }
      /* Pull the ghost toggle's text back to the content edge, not its padding. */
      .flip {
        margin-inline-start: -10px;
      }
      /* Focus ring set explicitly: shadow roots do not get the platform default. */
      :focus-visible {
        outline-style: solid;
        outline-width: 2px;
        outline-offset: 2px;
        outline-color: var(--color-primary);
      }
      /* Touch targets: 44px tall below the 40rem viewport, which is about the device. */
      @media (max-width: 39.99rem) {
        .flip,
        .back-btn,
        .link {
          min-height: 44px;
        }
      }
      @media (forced-colors: active) {
        :focus-visible {
          outline-color: Highlight;
        }
        /* Data swatches keep their series colour so the breakdown stays readable. */
        .swatch {
          forced-color-adjust: none;
        }
      }
    `
  ];

  updated(changed) {
    if (this._pendingFocus && changed.has('flipped')) {
      const target = this._pendingFocus;
      this._pendingFocus = '';
      this.renderRoot.querySelector(`#${target}`)?.focus();
    }
  }

  _toggle() {
    this.flipped = !this.flipped;
    this._pendingFocus = this.flipped ? 'back-btn' : 'flip-btn';
    emit(this, 'dbp-feed-card:flip', {id: this.item?.id ?? null, flipped: this.flipped});
  }

  renderFront(item, link) {
    const scores = item.scores ?? {};
    // One message per line, so translators can reorder the rank and the score.
    const rank = Number.isFinite(item.rank)
      ? i18n.getMessage('#{0} · score {1}', [num(item.rank), num(scores.final)])
      : i18n.getMessage('Score {0}', [num(scores.final)]);
    const typeTone = TYPE_TONE[item.type] ?? 'info';
    return html`<div class="face">
      <div class="row">
        <span class="badges">
          ${item.type
            ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${typeTone} label=${item.type}></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
            : nothing}
          ${item.priority
            ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone="neutral" label=${item.priority}></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
            : nothing}
        </span>
        <span class="rank">${rank}</span>
      </div>
      <h3 id="title" class="title">${item.title || '—'}</h3>
      <div class="meta">
        ${item.ref ? html`<span class="aiux-badge aiux-badge-sm ref">${item.ref}</span>` : nothing}
        ${item.isNew
          ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone="primary" label=${i18n.getMessage('New')}></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
          : nothing}
      </div>
      <p class="desc" title=${item.description ?? ''}>${item.description || '—'}</p>
      <p class="caption">
        <span>${i18n.getMessage('Source: {0}', [item.source || '—'])}</span>
        <span>${i18n.getMessage('Due: {0}', [displayDue(item.due) || '—'])}</span>
      </p>
      <div class="actions">
        <button id="flip-btn" type="button" class="flip aiux-btn aiux-btn-ghost aiux-btn-sm" aria-expanded="false" @click=${this._toggle}>
          ${icon({name: 'rotate-clockwise', size: 'xs'})}${i18n.getMessage('Why this card?')}
        </button>
        ${link
          ? html`<a class="link aiux-btn aiux-btn-primary aiux-btn-sm" href=${link}>${i18n.getMessage('Open task')}${icon({name: 'square-arrow-up-right', size: 'xs'})}</a>`
          : nothing}
      </div>
    </div>`;
  }

  renderBack(item) {
    const scores = item.scores ?? {};
    const pImp = times(scores.importance, 5);
    const pInt = times(scores.intent, 2);
    const pTime = times(scores.time, 3);
    const fatigue = Number.isFinite(scores.fatigue) ? scores.fatigue : null;
    const boost = Number.isFinite(scores.boost) ? scores.boost : null;
    const segments = [
      {label: i18n.getMessage('Importance'), value: pImp ?? 0, color: SERIES[0]},
      {label: i18n.getMessage('User intent'), value: pInt ?? 0, color: SERIES[1]},
      {label: i18n.getMessage('Time sensitivity'), value: pTime ?? 0, color: SERIES[2]}
    ];
    const row = (label, basis, points, swatch = '') => html`<tr>
      <th scope="row">${swatch ? html`<span class="swatch" aria-hidden="true" style=${styleMap({background: swatch})}></span>` : nothing}${label}</th>
      <td class="basis">${basis}</td>
      <td class="points">${points}</td>
    </tr>`;
    return html`<div class="face back">
      <div class="row">
        <h3 id="title" class="back-title">${i18n.getMessage('Scoring detail')}</h3>
        <button id="back-btn" type="button" class="back-btn aiux-btn aiux-btn-ghost aiux-btn-xs" aria-expanded="true" @click=${this._toggle}>
          ${icon({name: 'arrow-left', size: 'xs'})}${i18n.getMessage('Back')}
        </button>
      </div>
      <x-2350307-dashboar-dashboard-boilerplate-share-bar
        class="share"
        label=${i18n.getMessage('Score composition')}
        .segments=${segments}
        .total=${100}
      ></x-2350307-dashboar-dashboard-boilerplate-share-bar>
      <table aria-label=${i18n.getMessage('Score breakdown')}>
        <tbody>
          ${row(i18n.getMessage('Importance'), i18n.getMessage('{0}/10 × 5', [num(scores.importance)]), num(pImp), SERIES[0])}
          ${row(i18n.getMessage('User intent'), i18n.getMessage('{0}/10 × 2', [num(scores.intent)]), num(pInt), SERIES[1])}
          ${row(i18n.getMessage('Time sensitivity'), i18n.getMessage('{0}/10 × 3', [num(scores.time)]), num(pTime), SERIES[2])}
          <tr class="total">
            <th scope="row">${i18n.getMessage('Core score')}</th>
            <td></td>
            <td class="points">${num(scores.core)}</td>
          </tr>
          <tr>
            <th scope="row">${scores.exposures === 1 ? i18n.getMessage('Fatigue (1 exposure)') : i18n.getMessage('Fatigue ({0} exposures)', [formatValue(scores.exposures, 'integer')])}</th>
            <td></td>
            <td class="points neg">${fatigue ? num(-fatigue) : num(fatigue)}</td>
          </tr>
          <tr>
            <th scope="row">${i18n.getMessage('Strategic boost')}</th>
            <td></td>
            <td class="points pos">${boost ? i18n.getMessage('+{0}', [num(boost)]) : num(boost)}</td>
          </tr>
          <tr class="total">
            <th scope="row">${i18n.getMessage('Final score')}</th>
            <td></td>
            <td class="points">${num(scores.final)}</td>
          </tr>
        </tbody>
      </table>
      ${item.intentNote ? html`<p class="note">${item.intentNote}</p>` : nothing}
    </div>`;
  }

  render() {
    const item = this.item;
    if (!item || typeof item !== 'object') {
      return html`<article class="card aiux-card"><p class="empty">${i18n.getMessage('No task details to show.')}</p></article>`;
    }
    const link = safeHref(item.href);
    return html`<article class="card aiux-card" aria-label=${item.title || nothing}>
      ${this.flipped ? this.renderBack(item) : this.renderFront(item, link)}
    </article>`;
  }
}
