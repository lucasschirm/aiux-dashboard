import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {clampPct} from '../../shared/chart-math.js';
import {datavizTokens, SEQ} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';

// Track heights for barSize: sm 14px, md 18px, lg 26px.
const BAR = {sm: '0.875rem', md: '1.125rem', lg: '1.625rem'};
// Sequential steps from the first stage to the last, darkest first; stages
// past the fourth keep the lightest step (350).
const SEQ_STEPS = [650, 550, 450, 350];
const SINGLE_STEP = 450;

const finiteOrNull = (value) => (Number.isFinite(value) ? value : null);
// Percent text from a 0 to 100 share; a missing value reads as an em dash.
const percentText = (share) => formatValue(share === null ? null : share / 100, 'percent', {digits: 0});

/**
 * Ordered stages of one process. Each bar is sized against the first stage
 * (or the previous one with base="previous"). Drops between stages are
 * annotated when show-drop is set. The visual bars are hidden from assistive
 * technology; a table lists every stage with everything shown on screen:
 * value, share of the first stage, the step text and, with show-drop, the
 * drop.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-funnel-chart')
export default class FunnelChart extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Stages as {label, value, valueText?, stepText?, color?}, first stage first')})
  steps = [];

  @property({type: String, description: i18n.getMessage('Value format: number, integer, percent or compact')})
  format = 'integer';

  @property({type: String, description: i18n.getMessage('Layout: stacked (label above bar) or grid (label, bar and value in a row from a 40rem container)')})
  layout = 'stacked';

  @property({type: String, attribute: 'color-mode', description: i18n.getMessage('Colour: sequential steps from dark to light, or one single hue')})
  colorMode = 'sequential';

  @property({type: String, attribute: 'bar-size', description: i18n.getMessage('Bar height: sm, md or lg')})
  barSize = 'md';

  @property({type: Boolean, attribute: 'show-drop', description: i18n.getMessage('Annotate the share of each stage that did not continue')})
  showDrop = false;

  @property({type: String, description: i18n.getMessage('Bar width base: first stage or previous stage')})
  base = 'first';

  @property({type: String, description: i18n.getMessage('Accessible name of the stage table; empty uses a default')})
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

      .chart {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        min-width: 0;
      }

      .step {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        min-width: 0;
      }

      .line {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 0.5rem;
        min-width: 0;
        font-size: 0.8125rem;
        line-height: 1.125rem;
      }

      .name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--color-text-secondary);
      }

      .figures {
        min-width: 0;
        text-align: end;
        overflow-wrap: anywhere;
        color: var(--color-text-primary);
      }

      .value {
        font-weight: 600;
      }

      .share {
        margin-inline-start: 0.375rem;
        font-weight: 400;
        color: var(--color-text-tertiary);
      }

      .track {
        height: var(--bar-height, 1.125rem);
        border-radius: 4px;
        overflow: hidden;
        background: var(--color-base-300);
      }

      .fill {
        display: block;
        height: 100%;
        border-radius: 4px;
      }

      .drop {
        margin: 0;
        font-size: 0.6875rem;
        line-height: 1rem;
        color: var(--color-text-tertiary);
      }

      /* Grid layout: label, bar and figures on one row from a 40rem container.
         The figures column has a fixed width so every bar ends at the same x. */
      @container (min-width: 40rem) {
        .chart.grid .step {
          display: grid;
          grid-template-columns: minmax(0, 7.5rem) minmax(0, 1fr) 10rem;
          align-items: center;
          column-gap: 0.75rem;
          row-gap: 0.25rem;
        }

        .chart.grid .line {
          display: contents;
        }

        .chart.grid .name {
          grid-column: 1;
          grid-row: 1;
        }

        .chart.grid .track {
          grid-column: 2;
          grid-row: 1;
        }

        /* The step share stacks under the value and wraps, as on the board. */
        .chart.grid .figures {
          grid-column: 3;
          grid-row: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
        }

        .chart.grid .share {
          margin-inline-start: 0;
        }

        .chart.grid .drop {
          grid-column: 1 / -1;
          grid-row: 2;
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
    const stages = (Array.isArray(this.steps) ? this.steps : []).filter((step) => step && typeof step === 'object');
    if (!stages.length) {
      return html`<p class="empty">${i18n.getMessage('No data')}</p>`;
    }
    const values = stages.map((step) => finiteOrNull(step.value));
    const first = values[0] ?? 0;
    const byPrevious = this.base === 'previous';
    const sequential = this.colorMode !== 'single';
    const layout = this.layout === 'grid' ? 'grid' : 'stacked';
    const barHeight = BAR[this.barSize] ?? BAR.md;

    // One model per stage feeds both the visual rows and the table, so every
    // visible number is in the table too.
    const model = stages.map((step, i) => {
      const value = values[i];
      const previous = i > 0 ? values[i - 1] : null;
      // Width against the first stage, or the previous one; min 1% so a
      // non-zero stage stays visible.
      const denominator = byPrevious && i > 0 ? previous ?? 0 : first;
      const width = clampPct(value ?? 0, denominator);
      const share = clampPct(value ?? 0, first);
      let drop = 0;
      if (this.showDrop && i > 0 && value !== null && previous !== null && previous > 0) {
        drop = byPrevious ? 100 - width : Math.max(0, clampPct(previous, first) - share);
      }
      let stepText = step.stepText || '';
      if (!stepText && i > 0) {
        stepText = byPrevious
          ? i18n.getMessage('{0} of previous', [percentText(width)])
          : i18n.getMessage('{0} of first', [percentText(width)]);
      }
      return {
        label: String(step.label ?? ''),
        value,
        valueText: step.valueText ? String(step.valueText) : formatValue(value, this.format),
        color:
          step.color || (sequential ? SEQ[SEQ_STEPS[Math.min(i, SEQ_STEPS.length - 1)]] : SEQ[SINGLE_STEP]),
        fillWidth: width > 0 ? Math.max(1, width) : 0,
        share,
        stepText,
        drop
      };
    });

    const rows = model.map(
      (row) => html`<div class="step">
        <div class="line">
          <span class="name" title=${row.label}>${row.label}</span>
          <span class="figures">
            <span class="value">${row.valueText}</span>${row.stepText
              ? html`<span class="share">${row.stepText}</span>`
              : nothing}
          </span>
        </div>
        <div class="track">
          <span class="fill" style=${styleMap({width: `${row.fillWidth}%`, background: row.color})}></span>
        </div>
        ${row.drop > 0
          ? html`<p class="drop">${i18n.getMessage('↓ {0} did not continue', [percentText(row.drop)])}</p>`
          : nothing}
      </div>`
    );

    const tableName = this.label || i18n.getMessage('Funnel steps');
    return html`<div class="root">
      <div class=${`chart ${layout}`} style=${styleMap({'--bar-height': barHeight})} aria-hidden="true">
        ${rows}
      </div>
      <div class="sr-only"><table>
        <caption>${tableName}</caption>
        <thead>
          <tr>
            <th scope="col">${i18n.getMessage('Step')}</th>
            <th scope="col">${i18n.getMessage('Value')}</th>
            <th scope="col">${i18n.getMessage('Percent of first step')}</th>
            <th scope="col">${i18n.getMessage('Step share')}</th>
            ${this.showDrop ? html`<th scope="col">${i18n.getMessage('Did not continue')}</th>` : nothing}
          </tr>
        </thead>
        <tbody>
          ${model.map(
            (row) => html`<tr>
              <th scope="row">${row.label}</th>
              <td>${row.valueText}</td>
              <td>${percentText(row.value === null ? null : row.share)}</td>
              <td>${row.stepText || '—'}</td>
              ${this.showDrop
                ? html`<td>${row.drop > 0 ? percentText(row.drop) : '—'}</td>`
                : nothing}
            </tr>`
          )}
        </tbody>
      </table></div>
    </div>`;
  }
}
