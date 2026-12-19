import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {formatValue} from '../../shared/format.js';
import {safeHref} from '../../shared/url.js';
import '../../molecules/section-card/section-card.js';
import '../../atoms/score-ring/score-ring.js';
import '../../atoms/progress-meter/progress-meter.js';
import '../../atoms/delta-indicator/delta-indicator.js';
import '../../atoms/status-badge/status-badge.js';

// Status tone to the score-ring tone (the ring uses good/warning/serious/critical).
const RING_TONE = {success: 'good', warning: 'warning', serious: 'serious', error: 'critical'};

// Delta direction from the sign of the change; sentiment defaults to good for a rise.
const DIRECTION = (value) => (value > 0 ? 'up' : value < 0 ? 'down' : 'flat');
const SENTIMENT = {up: 'good', down: 'bad', flat: 'neutral'};

/**
 * Health score: a score ring with the change since the last period, four
 * sub-scores with their own meters, and a link to the score method. A
 * sub-score under the target says so in text as well as in the warning tone.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-health-score-card')
export default class HealthScoreCard extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Card heading; names the region for screen readers')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Short line under the heading')})
  description = '';

  @property({type: Number, description: i18n.getMessage('Overall score from 0 to 100; null shows an em dash')})
  score = null;

  @property({type: Object, description: i18n.getMessage('Change since the last period as {value, format?, valueText?, direction?, sentiment?}')})
  delta = null;

  @property({type: Number, description: i18n.getMessage('Target every sub-score is measured against')})
  target = 80;

  @property({type: Object, description: i18n.getMessage('Status badge as {tone, label}; null hides it')})
  status = null;

  @property({type: Array, description: i18n.getMessage('Sub-scores as {label, value} objects')})
  subscores = [];

  @property({type: String, attribute: 'link-label', description: i18n.getMessage('Text of the link to the score method; empty hides the link')})
  linkLabel = '';

  @property({type: String, description: i18n.getMessage('Link target; unsafe URLs render as plain text')})
  href = '';

  static styles = css`
    /* A grid so the card fills the row height when the host sits in a grid or flex row that sets one. */
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
      max-width: 100%;
    }
    x-2350307-dashboar-dashboard-boilerplate-section-card {
      height: 100%;
      min-width: 0;
    }
    .layout {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px;
      min-width: 0;
    }
    .ring-col {
      display: flex;
      flex: none;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      max-width: 100%;
    }
    .ring-caption {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: center;
      gap: 0 4px;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
    }
    .ring-caption .delta {
      font-weight: 600;
    }
    .subs {
      display: flex;
      flex: 1 1 160px;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .sub-head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      line-height: 18px;
      min-width: 0;
    }
    .sub-label {
      min-width: 0;
      overflow-wrap: anywhere;
      color: var(--color-text-secondary);
    }
    .sub-value {
      flex: none;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--color-text-primary);
    }
    .below {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 4px;
      font-size: 12px;
      line-height: 16px;
      font-weight: 600;
      color: var(--color-warning);
    }
    /* A visible border, not a background, so it survives forced colours. */
    .divider {
      width: 100%;
      height: 0;
      margin: 0;
      border: 0;
      border-top: 1px solid var(--color-border-subtle);
    }
    .link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      align-self: flex-start;
      min-height: 24px;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--color-primary);
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .link:hover {
      text-decoration: underline;
    }
    .link:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .plain {
      color: var(--color-text-secondary);
      font-weight: 500;
    }
    /* Touch target: 44px below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      .link {
        min-height: 44px;
      }
    }
  `;

  render() {
    const score = Number.isFinite(this.score) ? this.score : null;
    const change = this.delta && Number.isFinite(this.delta.value) ? this.delta.value : null;
    const direction = this.delta?.direction ?? (change === null ? 'flat' : DIRECTION(change));
    const sentiment = this.delta?.sentiment ?? SENTIMENT[direction] ?? 'neutral';
    const signed =
      this.delta?.valueText ?? (change !== null && change > 0 ? `+${formatValue(change, this.delta.format ?? 'integer')}` : formatValue(change, this.delta?.format ?? 'integer'));
    const target = Number.isFinite(this.target) ? this.target : 80;
    const link = safeHref(this.href);
    // A missing, info, neutral or primary status falls back to the score against the target.
    const ringTone = RING_TONE[this.status?.tone] ?? (score !== null && score >= target ? 'good' : 'warning');
    const subs = Array.isArray(this.subscores) ? this.subscores.filter((s) => s && typeof s === 'object') : [];

    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${this.heading} description=${this.description} heading-level="2">
      ${this.status
        ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
            slot="badge"
            tone=${this.status.tone ?? 'neutral'}
            label=${this.status.label ?? ''}
          ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
        : nothing}
      <div class="layout">
        <div class="ring-col">
          <x-2350307-dashboar-dashboard-boilerplate-score-ring .value=${score} size="lg" tone=${ringTone}></x-2350307-dashboar-dashboard-boilerplate-score-ring>
          <span class="ring-caption">
            <span>${i18n.getMessage('of 100')}</span>
            ${this.delta
              ? html`<x-2350307-dashboar-dashboard-boilerplate-delta-indicator
                  class="delta"
                  .value=${change}
                  .valueText=${signed}
                  .format=${this.delta.format ?? 'integer'}
                  .direction=${direction}
                  .sentiment=${sentiment}
                  .comparison=${this.delta.comparison ?? ''}
                ></x-2350307-dashboar-dashboard-boilerplate-delta-indicator>`
              : nothing}
          </span>
        </div>
        <ul class="subs" aria-label=${this.heading ? i18n.getMessage('{0} sub-scores', [this.heading]) : i18n.getMessage('Sub-scores')}>
          ${subs.map((sub) => {
            const value = Number.isFinite(sub.value) ? sub.value : null;
            const below = value !== null && value < target;
            const tone = below ? 'warning' : 'success';
            const shown = formatValue(value, 'integer');
            return html`<li>
              <div class="sub-head">
                <span class="sub-label">${sub.label ?? ''}</span>
                <span class="sub-value">${shown}</span>
              </div>
              <x-2350307-dashboar-dashboard-boilerplate-progress-meter
                .value=${value ?? 0}
                .max=${100}
                .tone=${tone}
                size="sm"
                label=${i18n.getMessage('{0}: {1}', [sub.label ?? '', shown])}
                value-text=${shown}
              ></x-2350307-dashboar-dashboard-boilerplate-progress-meter>
              ${below
                ? html`<span class="below">
                    ${icon({name: 'triangle-exclamation', size: 'xs'})}
                    ${i18n.getMessage('Below target {0}', [formatValue(target, 'integer')])}
                  </span>`
                : nothing}
            </li>`;
          })}
        </ul>
      </div>
      ${this.linkLabel
        ? html`<hr class="divider" />
            ${link
              ? html`<a class="link" href=${link}>${icon({name: 'circle-question', size: 'sm'})}${this.linkLabel}</a>`
              : html`<span class="link plain">${icon({name: 'circle-question', size: 'sm'})}${this.linkLabel}</span>`}`
        : nothing}
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }
}
