import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {formatValue} from '../../shared/format.js';
import {emit} from '../../shared/events.js';
import {scoreCard, timeSensitivity} from './score-card.js';
import '../../molecules/select-field/select-field.js';
import '../../atoms/progress-meter/progress-meter.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const whole = (value, fallback) => (Number.isFinite(value) ? Math.round(value) : fallback);

/**
 * How scoring works (help drawer content): the numbered pipeline and a
 * simulator that scores one card from its priority, days to the deadline and
 * exposures without engagement. The simulator keeps its own state and reports
 * each change.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-scoring-guide')
export default class ScoringGuide extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Pipeline steps as {n, title, description} objects')})
  steps = [];

  @property({type: Object, description: i18n.getMessage('Simulator as {priorities, priority, days, exposures, maxDays, maxExposures}; null hides it')})
  simulator = null;

  @state() _priority = '';
  @state() _days = 0;
  @state() _exposures = 0;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .guide {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }
    ol {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 0;
      padding-inline-start: 1.5em;
      list-style: decimal;
    }
    li {
      min-width: 0;
      padding-inline-start: 4px;
      overflow-wrap: anywhere;
    }
    .step-title {
      font-size: 13px;
      font-weight: 600;
      line-height: 18px;
      color: var(--color-text-primary);
    }
    .step-desc {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-secondary);
    }
    .empty {
      margin: 0;
      font-size: 13px;
      color: var(--color-text-secondary);
    }
    .sim {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 16px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
    }
    .sim-title {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 20px;
      color: var(--color-text-primary);
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .field-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      font-weight: 500;
      line-height: 18px;
      color: var(--color-text-primary);
    }
    .field-value {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    input[type='range'] {
      width: 100%;
      min-width: 0;
      margin: 0;
      accent-color: var(--color-primary);
    }
    input[type='range']:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .formula {
      margin: 0;
      padding: 12px;
      border-radius: var(--radius-field, 8px);
      background: var(--color-base-200);
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
      font-size: 12px;
      line-height: 18px;
      overflow-wrap: anywhere;
      color: var(--color-text-primary);
      white-space: normal;
    }
    .result {
      display: flex;
      align-items: center;
      gap: 16px;
      min-width: 0;
    }
    .final {
      flex: none;
      font-size: 40px;
      line-height: 44px;
      font-weight: 650;
      color: var(--color-text-primary);
    }
    .result-meter {
      flex: 1 1 auto;
      min-width: 0;
    }
    /* Touch targets: 44px tall below the 40rem viewport, which is about the device. */
    @media (max-width: 39.99rem) {
      input[type='range'] {
        min-height: 44px;
      }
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
      input[type='range']:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  willUpdate(changed) {
    if (changed.has('simulator')) {
      const sim = this.simulator ?? {};
      this._priority = typeof sim.priority === 'string' ? sim.priority : (this.priorities[0]?.value ?? '');
      this._days = whole(sim.days, 0);
      this._exposures = whole(sim.exposures, 0);
    }
  }

  get priorities() {
    return Array.isArray(this.simulator?.priorities) ? this.simulator.priorities.filter((p) => p && typeof p === 'object') : [];
  }

  // The simulator's numbers, clamped to the ranges its sliders offer.
  get model() {
    const sim = this.simulator ?? {};
    const maxDays = whole(sim.maxDays, 30);
    const maxExposures = whole(sim.maxExposures, 14);
    const choice = this.priorities.find((p) => p.value === this._priority) ?? this.priorities[0];
    const importance = Number.isFinite(choice?.importance) ? choice.importance : 0;
    const days = clamp(this._days, 0, maxDays);
    const exposures = clamp(this._exposures, 0, maxExposures);
    const time = timeSensitivity(days);
    const result = scoreCard({importance, time, exposures});
    return {maxDays, maxExposures, days, exposures, importance, time, ...result};
  }

  _report() {
    const m = this.model;
    emit(this, 'dbp-scoring-guide:change', {priority: this._priority, days: m.days, exposures: m.exposures, final: m.final});
  }

  _onPriority = (event) => {
    this._priority = event.detail.value;
    this._report();
  };

  _onDays = (event) => {
    this._days = Number(event.target.value);
    this._report();
  };

  _onExposures = (event) => {
    this._exposures = Number(event.target.value);
    this._report();
  };

  renderSimulator() {
    const m = this.model;
    const priorities = this.priorities.map((p) => ({value: p.value, label: p.label ?? p.value}));
    const formula = i18n.getMessage('({0} × 5) + (5 × 2) + ({1} × 3) = {2} core − {3} fatigue + 0 boost', [
      formatValue(m.importance, 'integer'),
      formatValue(m.time, 'integer'),
      formatValue(m.core, 'integer'),
      formatValue(m.fatigue, 'integer')
    ]);
    return html`<section class="sim" aria-labelledby="sim-title">
      <h3 id="sim-title" class="sim-title">${i18n.getMessage('Try it: score one card')}</h3>
      <x-2350307-dashboar-dashboard-boilerplate-select-field
        label=${i18n.getMessage('Priority')}
        name="priority"
        size="sm"
        .options=${priorities}
        .value=${this._priority}
        @dbp-select-field:change=${this._onPriority}
      ></x-2350307-dashboar-dashboard-boilerplate-select-field>
      <div class="field">
        <div class="field-head">
          <label for="sc-days">${i18n.getMessage('Days to deadline')}</label>
          <span class="field-value">${formatValue(m.days, 'integer')}</span>
        </div>
        <input
          id="sc-days"
          type="range"
          min="0"
          max=${m.maxDays}
          step="1"
          .value=${String(m.days)}
          aria-valuetext=${m.days === 1 ? i18n.getMessage('1 day') : i18n.getMessage('{0} days', [formatValue(m.days, 'integer')])}
          @input=${this._onDays}
        />
      </div>
      <div class="field">
        <div class="field-head">
          <label for="sc-exposures">${i18n.getMessage('Exposures without engagement')}</label>
          <span class="field-value">${formatValue(m.exposures, 'integer')}</span>
        </div>
        <input
          id="sc-exposures"
          type="range"
          min="0"
          max=${m.maxExposures}
          step="1"
          .value=${String(m.exposures)}
          aria-valuetext=${m.exposures === 1 ? i18n.getMessage('1 exposure') : i18n.getMessage('{0} exposures', [formatValue(m.exposures, 'integer')])}
          @input=${this._onExposures}
        />
      </div>
      <p class="formula">${formula}</p>
      <div class="result">
        <span class="final" aria-hidden="true">${formatValue(m.final, 'integer')}</span>
        <span class="sr-only" role="status">${i18n.getMessage('Final score {0}', [formatValue(m.final, 'integer')])}</span>
        <x-2350307-dashboar-dashboard-boilerplate-progress-meter
          class="result-meter"
          label=${i18n.getMessage('Final score')}
          caption=${i18n.getMessage('Final score, bounded 0–100')}
          value-text=${i18n.getMessage('{0} out of 100', [formatValue(m.final, 'integer')])}
          .value=${m.final}
          .max=${100}
        ></x-2350307-dashboar-dashboard-boilerplate-progress-meter>
      </div>
    </section>`;
  }

  render() {
    const steps = Array.isArray(this.steps) ? this.steps.filter((s) => s && typeof s === 'object') : [];
    const hasSimulator = Boolean(this.simulator) && this.priorities.length > 0;
    if (!steps.length && !hasSimulator) {
      return html`<p class="empty">${i18n.getMessage('No scoring steps to show.')}</p>`;
    }
    return html`<div class="guide">
      ${steps.length
        ? html`<ol>
            ${steps.map(
              (step, index) => html`<li value=${whole(step.n, index + 1)}>
                <div class="step-title">${step.title ?? ''}</div>
                <div class="step-desc">${step.description ?? ''}</div>
              </li>`
            )}
          </ol>`
        : nothing}
      ${hasSimulator ? this.renderSimulator() : nothing}
    </div>`;
  }
}
