import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {formatValue} from '../../shared/format.js';
import {emit} from '../../shared/events.js';
import '../../molecules/section-card/section-card.js';
import '../../atoms/status-badge/status-badge.js';

// Step status to badge tone. Anything else reads as neutral with its own text.
const STEP_TONE = {success: 'success', error: 'error'};

const stepLabel = (status) => {
  if (status === 'success') return i18n.getMessage('Success');
  if (status === 'error') return i18n.getMessage('Failed');
  return status ?? '';
};

/**
 * One agent turn from a session: the user input, the execution steps (a
 * disclosure with a status per step), the output with its option chips, and
 * the scores. Columns go 4, then 2, then 1 as the card narrows.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-turn-card')
export default class TurnCard extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Turn as {n, input, time, agent, stepsText, open, steps, output, options, scores}')})
  turn = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    .columns {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      min-width: 0;
    }
    @container (min-width: 40rem) {
      .columns {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @container (min-width: 64rem) {
      .columns {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    .column {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .eyebrow {
      font-size: 11px;
      font-weight: 600;
      line-height: 16px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--color-text-tertiary);
    }
    .bubble {
      padding: 10px 12px;
      border-radius: var(--radius-field, 8px);
      font-size: 13px;
      line-height: 18px;
      overflow-wrap: anywhere;
      color: var(--color-text-primary);
    }
    .bubble.input {
      background: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
    }
    .bubble.output {
      background: var(--color-base-200);
    }
    .caption {
      font-size: 12px;
      line-height: 16px;
      overflow-wrap: anywhere;
      color: var(--color-text-secondary);
    }
    details {
      min-width: 0;
      padding: 8px 10px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-field, 8px);
    }
    summary {
      min-width: 0;
      font-size: 13px;
      font-weight: 600;
      line-height: 18px;
      cursor: pointer;
      overflow-wrap: anywhere;
      color: var(--color-text-primary);
    }
    summary .caption {
      font-weight: 400;
    }
    ol {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 8px 0 0;
      padding-inline-start: 18px;
      font-size: 12px;
      line-height: 16px;
    }
    .step {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      min-width: 0;
    }
    .step-label {
      min-width: 0;
      overflow-wrap: anywhere;
      color: var(--color-text-primary);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      min-width: 0;
    }
    /* A soft pill that grows with its text, so a long option wraps inside it. */
    .chip {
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
      font-size: 11px;
      color: var(--color-text-primary);
    }
    .scores {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      min-width: 0;
    }
    .graph-btn {
      white-space: nowrap;
    }
    /* Focus ring set explicitly: shadow roots do not get the platform default. */
    :focus-visible,
    summary:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Touch targets: 44px tall below the 40rem viewport, which is about the device. */
    @media (max-width: 39.99rem) {
      .graph-btn,
      summary {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      :focus-visible,
      summary:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _viewGraph() {
    emit(this, 'dbp-turn-card:view-graph', {n: this.turn?.n ?? null});
  }

  renderSteps(steps) {
    if (!steps.length) {
      return html`<p class="caption">${i18n.getMessage('No steps recorded.')}</p>`;
    }
    return html`<ol>
      ${steps.map(
        (step) => html`<li class="step">
          <span class="step-label">${step.label ?? ''}</span>
          <x-2350307-dashboar-dashboard-boilerplate-status-badge
            size="xs"
            tone=${STEP_TONE[step.status] ?? 'neutral'}
            label=${stepLabel(step.status)}
          ></x-2350307-dashboar-dashboard-boilerplate-status-badge>
          <span class="caption">${formatValue(step.ms, 'duration')}</span>
        </li>`
      )}
    </ol>`;
  }

  render() {
    const turn = this.turn ?? {};
    const steps = Array.isArray(turn.steps) ? turn.steps.filter((s) => s && typeof s === 'object') : [];
    const options = Array.isArray(turn.options) ? turn.options.filter((o) => o !== null && o !== undefined && o !== '') : [];
    const scores = Array.isArray(turn.scores) ? turn.scores.filter((s) => s && typeof s === 'object') : [];
    const agent = turn.agent ? turn.agent : '—';
    const summary = turn.stepsText ? i18n.getMessage('{0} · {1}', [agent, turn.stepsText]) : agent;

    return html`<div class="root"><x-2350307-dashboar-dashboard-boilerplate-section-card
      heading=${i18n.getMessage('Turn {0}', [formatValue(turn.n, 'integer')])}
      heading-level="2"
    >
      <button slot="actions" type="button" class="graph-btn aiux-btn aiux-btn-ghost aiux-btn-xs" @click=${this._viewGraph}>
        ${icon({name: 'tree-flow', size: 'xs'})}${i18n.getMessage('View in graph')}
      </button>
      <div class="columns">
        <div class="column">
          <span class="eyebrow">${i18n.getMessage('Input')}</span>
          <div class="bubble input">${turn.input || '—'}</div>
          <span class="caption">${i18n.getMessage('User · {0}', [turn.time || '—'])}</span>
        </div>
        <div class="column">
          <span class="eyebrow">${i18n.getMessage('Execution')}</span>
          <details ?open=${Boolean(turn.open)}>
            <summary>${summary}</summary>
            ${this.renderSteps(steps)}
          </details>
        </div>
        <div class="column">
          <span class="eyebrow">${i18n.getMessage('Output')}</span>
          <div class="bubble output">${turn.output || '—'}</div>
          ${options.length
            ? html`<div class="chips">
                ${options.map((option) => html`<span class="aiux-badge aiux-badge-sm chip">${option}</span>`)}
              </div>`
            : nothing}
        </div>
        <div class="column">
          <span class="eyebrow">${i18n.getMessage('Scores')}</span>
          ${scores.length
            ? html`<div class="scores">
                ${scores.map(
                  (score) => html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
                    tone=${score.tone ?? 'neutral'}
                    label=${score.label ?? ''}
                  ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
                )}
              </div>`
            : html`<p class="caption">${i18n.getMessage('No scores recorded.')}</p>`}
        </div>
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-section-card></div>`;
  }
}
