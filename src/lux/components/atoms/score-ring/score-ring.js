import {html, svg, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';

// The viewBox equals the pixel box, so stroke widths are real pixels.
const SIZES = {
  sm: {box: 88, stroke: 9},
  lg: {box: 148, stroke: 12}
};

/**
 * Score from 0 to 100 drawn as a ring, with the value in the centre and an
 * optional caption under it. A missing score shows an em dash.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-score-ring')
export default class ScoreRing extends AIUXElement {
  @property({type: Number, description: i18n.getMessage('Score from 0 to 100; values outside the range are clamped')})
  value = 0;

  @property({type: String, description: i18n.getMessage('Ring size: sm (88px) or lg (148px)')})
  size = 'lg';

  @property({type: String, description: i18n.getMessage('Status tone: good, warning, serious or critical')})
  tone = 'good';

  @property({type: String, description: i18n.getMessage('Accessible name; empty uses the score out of 100')})
  label = '';

  @property({type: String, description: i18n.getMessage('Visible text under the ring')})
  caption = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        max-width: 100%;
        min-width: 0;
      }

      .ring {
        position: relative;
        flex: none;
        width: var(--ring-size);
        height: var(--ring-size);
        --ring-size: 9.25rem;
      }

      .ring.sm {
        --ring-size: 5.5rem;
      }

      svg {
        display: block;
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }

      .track {
        fill: none;
        stroke: var(--color-base-300);
      }

      .arc {
        fill: none;
        stroke-linecap: round;
      }

      .value {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-size: 2.5rem;
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        line-height: 1;
      }

      .ring.sm .value {
        font-size: 1.25rem;
      }

      .caption {
        max-width: 100%;
        text-align: center;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }

      @media (forced-colors: active) {
        .track {
          stroke: ButtonBorder;
        }

        .arc {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const size = this.size === 'sm' ? 'sm' : 'lg';
    const {box, stroke} = SIZES[size];
    const center = box / 2;
    const radius = center - stroke / 2 - 1;
    const circumference = 2 * Math.PI * radius;
    const score = Number.isFinite(this.value) ? Math.min(100, Math.max(0, this.value)) : null;
    const shown = formatValue(score, 'integer');
    const name =
      this.label ||
      (score === null
        ? i18n.getMessage('No score')
        : i18n.getMessage('{0} out of 100', [shown]));
    const arc = score ? (circumference * score) / 100 : 0;
    return html`
      <div class=${`ring ${size}`}>
        <svg viewBox="0 0 ${box} ${box}" role="img" aria-label=${name} focusable="false">
          <circle class="track" cx=${center} cy=${center} r=${radius} stroke-width=${stroke}></circle>
          ${score
            ? svg`<circle
                class="arc"
                cx=${center}
                cy=${center}
                r=${radius}
                stroke-width=${stroke}
                style=${styleMap({stroke: markTone(this.tone), 'stroke-dasharray': `${arc} ${circumference}`})}
              ></circle>`
            : nothing}
        </svg>
        <span class="value" aria-hidden="true">${shown}</span>
      </div>
      ${this.caption ? html`<span class="caption">${this.caption}</span>` : nothing}
    `;
  }
}
