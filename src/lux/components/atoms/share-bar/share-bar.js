import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct} from '../../shared/chart-math.js';
import {datavizTokens, SERIES} from '../../shared/dataviz.js';
import {formatValue, resolveLocale} from '../../shared/format.js';

// Segment label as text; a missing label reads as an empty string.
const labelOf = (segment) => String(segment?.label ?? '');

/**
 * One 100% bar split into shares of a total. Segments keep the fixed series
 * order unless a colour is given; whatever the total does not cover stays as
 * an empty track.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-share-bar')
export default class ShareBar extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Segments as {label, value, color?}; colour defaults to the series order')})
  segments = [];

  @property({type: Number, description: i18n.getMessage('Total the shares are measured against; omit to use the sum')})
  total = null;

  @property({type: String, description: i18n.getMessage('Bar height: sm, md, lg or xl')})
  size = 'md';

  @property({type: String, description: i18n.getMessage('Accessible name placed before the segment list')})
  label = '';

  @property({type: String, description: i18n.getMessage('Visible text under the bar; empty shows none')})
  caption = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .track {
        --bar-height: 1rem;
        display: flex;
        gap: 2px;
        box-sizing: border-box;
        width: 100%;
        height: var(--bar-height);
        border-radius: 4px;
        overflow: hidden;
        background: var(--color-base-300);
      }

      .track.sm {
        --bar-height: 0.75rem;
      }

      .track.lg {
        --bar-height: 1.25rem;
      }

      .track.xl {
        --bar-height: 1.75rem;
        border-radius: 6px;
      }

      .segment {
        flex: 0 1 auto;
        min-width: 0;
        height: 100%;
        border-radius: 3px;
      }

      .track.xl .segment {
        border-radius: 4px;
      }

      .caption {
        display: block;
        margin-top: 0.25rem;
        font-size: 0.875rem;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }

      @media (forced-colors: active) {
        .track {
          border: 1px solid ButtonBorder;
        }

        .segment {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const items = Array.isArray(this.segments) ? this.segments : [];
    const values = items.map((s) => (Number.isFinite(s?.value) && s.value > 0 ? s.value : 0));
    const sum = values.reduce((a, b) => a + b, 0);
    const total = Number.isFinite(this.total) ? this.total : sum;

    // Widths never add up past 100%, even when the total is below the sum.
    let used = 0;
    const shares = items.map((s, i) => {
      const pct = Math.min(clampPct(values[i], total), 100 - used);
      used += pct;
      const share = formatValue(pct / 100, 'percent');
      return {
        pct,
        title: i18n.getMessage('{0} {1}', [labelOf(s), share]),
        color: s?.color || SERIES[i] || 'var(--dbp-viz-muted)'
      };
    });

    const list = new Intl.ListFormat(resolveLocale(), {style: 'long', type: 'unit'}).format(
      shares.map((s) => s.title)
    );
    const name = this.label && list ? i18n.getMessage('{0}: {1}', [this.label, list]) : this.label || list;
    const size = ['sm', 'lg', 'xl'].includes(this.size) ? this.size : 'md';
    return html`
      <div
        class=${size === 'md' ? 'track' : `track ${size}`}
        role=${name ? 'img' : nothing}
        aria-label=${name || nothing}
        aria-hidden=${name ? nothing : 'true'}
      >
        ${shares
          .filter((s) => s.pct > 0)
          .map(
            (s) => html`<span
              class="segment"
              style=${styleMap({width: `${s.pct}%`, background: s.color})}
              title=${s.title}
            ></span>`
          )}
      </div>
      ${this.caption ? html`<span class="caption">${this.caption}</span>` : nothing}
    `;
  }
}
