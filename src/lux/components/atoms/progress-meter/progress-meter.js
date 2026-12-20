import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct} from '../../shared/chart-math.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';

/**
 * Progress toward a total, with an optional target tick. The bar fills with
 * the tone colour (platform `aiux-progress` uses currentColor); the target is
 * announced in text for screen readers.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-progress-meter')
export default class ProgressMeter extends AIUXElement {
  @property({type: Number, description: i18n.getMessage('Current value, clamped to 0 through max')})
  value = 0;

  @property({type: Number, description: i18n.getMessage('Total that equals a full bar; 0 or invalid uses 100')})
  max = 100;

  @property({type: Number, description: i18n.getMessage('Target value shown as a tick, clamped to the bar; omit for none')})
  target = null;

  @property({type: String, description: i18n.getMessage('Colour: a tone name or series-1 to series-8')})
  tone = 'primary';

  @property({type: String, description: i18n.getMessage('Bar height: sm or md')})
  size = 'md';

  @property({type: String, description: i18n.getMessage('Accessible name of the meter; falls back to the caption')})
  label = '';

  @property({type: String, attribute: 'value-text', description: i18n.getMessage('Spoken value text, for example 34 percent')})
  valueText = '';

  @property({type: String, description: i18n.getMessage('Visible text under the meter; empty shows none')})
  caption = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .meter {
        position: relative;
        width: 100%;
      }

      progress {
        display: block;
        width: 100%;
      }

      progress.sm {
        height: 0.375rem;
      }

      .caption {
        display: block;
        margin-top: 0.25rem;
        font-size: 0.875rem;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }

      .tick {
        position: absolute;
        top: -0.25rem;
        bottom: -0.25rem;
        width: 0.125rem;
        transform: translateX(-50%);
        border-radius: 1px;
        background: var(--color-base-content);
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
        progress {
          forced-color-adjust: none;
          outline: 1px solid ButtonBorder;
        }

        .tick {
          forced-color-adjust: none;
          background: CanvasText;
        }
      }
    `
  ];

  render() {
    // Invalid or zero maximums fall back to 100; the value is clamped to the bar.
    const total = Number.isFinite(this.max) && this.max > 0 ? this.max : 100;
    const raw = Number.isFinite(this.value) ? this.value : 0;
    const current = Math.min(total, Math.max(0, raw));
    const hasTarget = Number.isFinite(this.target);
    const targetPct = hasTarget ? clampPct(this.target, total) : 0;
    const targetText = hasTarget ? i18n.getMessage('Target {0}', [formatValue(this.target, 'number')]) : '';
    const name = this.label || this.caption;
    return html`
      <div class="meter">
        <progress
          class=${this.size === 'sm' ? 'aiux-progress sm' : 'aiux-progress'}
          style=${styleMap({color: markTone(this.tone)})}
          max=${total}
          value=${current}
          aria-label=${name || nothing}
          aria-hidden=${name ? nothing : 'true'}
          aria-valuetext=${this.valueText || nothing}
        ></progress>
        ${hasTarget
          ? html`<span class="tick" style=${styleMap({left: `${targetPct}%`})} aria-hidden="true"></span>
              <span class="sr-only">${targetText}</span>`
          : nothing}
      </div>
      ${this.caption ? html`<span class="caption">${this.caption}</span>` : nothing}
    `;
  }
}
