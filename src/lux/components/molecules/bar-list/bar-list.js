import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct} from '../../shared/chart-math.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';
import {safeHref} from '../../shared/url.js';

const finiteOrNull = (value) => (Number.isFinite(value) ? value : null);

/**
 * Ranked magnitudes, one row per item: label, a track filled to the share of
 * the largest value, and the value text. Rows with an href link to their
 * record. Below a 40rem container the value moves under the label.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-bar-list')
export default class BarList extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Rows as {label, value, valueText?, href?}, in the order shown')})
  items = [];

  @property({type: String, description: i18n.getMessage('Format for values: number, integer, percent, compact or currency')})
  format = 'number';

  @property({type: Boolean, description: i18n.getMessage('Show rank numbers and use an ordered list')})
  ranked = false;

  @property({type: String, attribute: 'bar-size', description: i18n.getMessage('Track height: sm (6px) or md (8px)')})
  barSize = 'md';

  @property({type: String, description: i18n.getMessage('Colour of the bars: a tone name or series-1 to series-8')})
  tone = 'series-1';

  @property({type: String, description: i18n.getMessage('Accessible name of the list; empty leaves it unnamed')})
  label = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .root {
        container-type: inline-size;
        contain-intrinsic-inline-size: 20rem;
        min-width: 0;
        max-width: 100%;
      }

      .empty {
        margin: 0;
        font-size: 0.8125rem;
        line-height: 1.125rem;
        color: var(--color-text-secondary);
      }

      ul,
      ol {
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
      }

      .row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: auto auto;
        align-items: center;
        column-gap: 0.75rem;
        row-gap: 0.25rem;
        min-width: 0;
        font-size: 0.8125rem;
        line-height: 1.125rem;
      }

      .name {
        grid-column: 1;
        grid-row: 1;
        display: flex;
        align-items: center;
        gap: 0.375rem;
        min-width: 0;
        color: var(--color-text-secondary);
      }

      .rank {
        flex: none;
        min-width: 1.25rem;
        color: var(--color-text-tertiary);
      }

      .text {
        display: block;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* Link hit area: 24px tall; 44px below the 40rem viewport breakpoint (the device, never the container). */
      .link {
        display: flex;
        align-items: center;
        min-width: 0;
        min-height: 1.5rem;
        color: var(--color-text-primary);
        text-decoration: underline;
        text-underline-offset: 2px;
      }

      @media (max-width: 39.99rem) {
        .link {
          min-height: 44px;
        }
      }

      .link:focus-visible {
        outline-style: solid;
        outline-width: 2px;
        outline-offset: 2px;
        outline-color: var(--color-primary);
        border-radius: 2px;
      }

      .track {
        grid-column: 1 / -1;
        grid-row: 2;
        height: 0.5rem;
        border-radius: 4px;
        overflow: hidden;
        background: var(--color-base-300);
      }

      .track.sm {
        height: 0.375rem;
      }

      .fill {
        display: block;
        height: 100%;
        border-radius: 4px;
      }

      .value {
        grid-column: 2;
        grid-row: 1;
        white-space: nowrap;
        text-align: end;
        font-weight: 600;
        color: var(--color-text-primary);
      }

      /* Ranked tracks sit under the label, past the rank number. */
      .ranked .track {
        margin-inline-start: 1.125rem;
      }

      @container (min-width: 40rem) {
        .ranked .track {
          margin-inline-start: 0;
        }

        /* The list is one grid and each row takes its columns (subgrid), so
           every track ends at the same x and the value column is only as wide
           as the longest value. */
        ul,
        ol {
          display: grid;
          grid-template-columns: minmax(0, 7.5rem) minmax(0, 1fr) max-content;
          gap: 0.625rem 0.75rem;
        }

        .row {
          grid-column: 1 / -1;
          grid-template-columns: subgrid;
          grid-template-rows: auto;
          row-gap: 0;
        }

        .name {
          grid-column: 1;
          grid-row: 1;
        }

        .track {
          grid-column: 2;
          grid-row: 1;
        }

        .value {
          grid-column: 3;
          grid-row: 1;
        }

      }

      @media (forced-colors: active) {
        .track {
          border: 1px solid ButtonBorder;
        }

        .fill {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const list = (Array.isArray(this.items) ? this.items : []).filter((item) => item && typeof item === 'object');
    if (!list.length) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }
    const values = list.map((item) => finiteOrNull(item.value));
    const max = Math.max(0, ...values.filter((value) => value !== null));
    const color = markTone(this.tone);
    const trackClass = this.barSize === 'sm' ? 'track sm' : 'track';
    const name = this.label || nothing;

    const rows = list.map((item, i) => {
      const label = String(item.label ?? '');
      const href = safeHref(item.href);
      const text = item.valueText ? String(item.valueText) : formatValue(values[i], this.format);
      const content = html`<span class="text" title=${label}>${label}</span>`;
      return html`<li class="row">
        <div class="name">
          ${this.ranked ? html`<span class="rank" aria-hidden="true">${i + 1}</span>` : nothing}
          ${href ? html`<a class="link" href=${href}>${content}</a>` : content}
        </div>
        <span class="value">${text}</span>
        <div class=${trackClass} aria-hidden="true">
          <span class="fill" style=${styleMap({width: `${clampPct(values[i] ?? 0, max)}%`, background: color})}></span>
        </div>
      </li>`;
    });

    return html`<div class="root">${this.ranked
      ? html`<ol class="ranked" aria-label=${name}>${rows}</ol>`
      : html`<ul aria-label=${name}>${rows}</ul>`}
    </div>`;
  }
}
