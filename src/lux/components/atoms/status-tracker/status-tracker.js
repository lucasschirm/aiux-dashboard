import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {resolveLocale} from '../../shared/format.js';

/**
 * Row of equal segments, one per item (a run, a check, a day), each coloured
 * by its tone and titled for hover. The summary names the whole row for
 * screen readers; the caption states the counts in text.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-status-tracker')
export default class StatusTracker extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Segments as {tone, title} objects, drawn left to right')})
  segments = [];

  @property({type: String, description: i18n.getMessage('Name of the series the segments belong to')})
  label = '';

  @property({type: String, attribute: 'value-text', description: i18n.getMessage('Summary value, for example 5 of 7 passed')})
  valueText = '';

  @property({type: String, description: i18n.getMessage('Visible text under the row; empty shows none')})
  caption = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .track {
        display: flex;
        gap: 2px;
        width: 100%;
        min-height: 1.75rem;
      }

      .caption {
        display: block;
        margin-top: 0.25rem;
        font-size: 0.875rem;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }

      .segment {
        flex: 1 1 0;
        min-width: 0;
        height: 1.75rem;
        border-radius: 3px;
      }

      @media (forced-colors: active) {
        .segment {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const segments = Array.isArray(this.segments) ? this.segments : [];
    const summary =
      this.label && this.valueText
        ? i18n.getMessage('{0}: {1}', [this.label, this.valueText])
        : this.label || this.valueText;
    const titles = segments.map((s) => s?.title).filter(Boolean);
    const name = summary || new Intl.ListFormat(resolveLocale(), {style: 'long', type: 'unit'}).format(titles);
    return html`
      <div
        class="track"
        role=${name ? 'img' : nothing}
        aria-label=${name || nothing}
        aria-hidden=${name ? nothing : 'true'}
      >
        ${segments.map(
          (s) => html`<span
            class="segment"
            style=${styleMap({background: markTone(s?.tone)})}
            title=${s?.title || nothing}
          ></span>`
        )}
      </div>
      ${this.caption ? html`<span class="caption">${this.caption}</span>` : nothing}
    `;
  }
}
