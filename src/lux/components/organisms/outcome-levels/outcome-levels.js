import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {datavizTokens, toneVar} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';
import '../../atoms/progress-meter/progress-meter.js';

// A ratio (0 to 1) as the bar fill in percent, clamped; a missing ratio is an empty bar.
const barPercent = (pct) => (Number.isFinite(pct) ? Math.min(100, Math.max(0, pct * 100)) : 0);

/**
 * Funnel-like outcome levels: each level has an eyebrow ("Level n") and a row
 * of bordered boxes with a label, a description, the count, its share and a
 * meter. One box is full width; up to three per row from 64rem, two from 40rem.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-outcome-levels')
export default class OutcomeLevels extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Levels as {label?, boxes: [{label, description, value, pct, tone}]}; pct is a ratio from 0 to 1')})
  levels = [];

  @property({type: String, attribute: 'empty-text', description: i18n.getMessage('Text shown when there are no levels; empty uses No data')})
  emptyText = '';

  static styles = [datavizTokens, css`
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
    .levels {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .level {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .eyebrow {
      font-size: 12px;
      line-height: 16px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-text-tertiary);
    }
    .boxes {
      display: grid;
      gap: 12px;
      min-width: 0;
      grid-template-columns: minmax(0, 1fr);
    }
    @container (min-width: 40rem) {
      .boxes.two,
      .boxes.three {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @container (min-width: 64rem) {
      .boxes.three {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    .box {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      padding: 12px 14px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-field, 8px);
    }
    .box-label {
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .box-desc {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .box-figures {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 8px;
      min-width: 0;
    }
    .count {
      font-size: 20px;
      line-height: 26px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--color-text-primary);
    }
    .share {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      font-variant-numeric: tabular-nums;
    }
    .empty {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-secondary);
    }
  `];

  render() {
    const levels = (Array.isArray(this.levels) ? this.levels : []).filter((level) => level && typeof level === 'object');
    if (!levels.length) {
      return html`<p class="empty">${this.emptyText || i18n.getMessage('No data')}</p>`;
    }
    return html`<div class="root"><div class="levels">
      ${levels.map((level, index) => {
        const boxes = (Array.isArray(level.boxes) ? level.boxes : []).filter((box) => box && typeof box === 'object');
        const columns = boxes.length >= 3 ? 'three' : boxes.length === 2 ? 'two' : 'one';
        // The eyebrow is the level's name; the group is labelled with the same text.
        const name = level.label || i18n.getMessage('Level {0}', [String(index + 1)]);
        return html`<div class="level" role="group" aria-label=${name}>
          <span class="eyebrow" aria-hidden="true">${name}</span>
          <div class=${`boxes ${columns}`}>
            ${boxes.map((box) => {
              const tone = box.tone || 'success';
              const count = formatValue(Number.isFinite(box.value) ? box.value : null, 'integer');
              const share = formatValue(Number.isFinite(box.pct) ? box.pct : null, 'percent', {digits: 0});
              return html`<div class="box">
                <span class="box-label" style=${`color: ${toneVar(tone)}`}>${box.label ?? ''}</span>
                ${box.description ? html`<span class="box-desc">${box.description}</span>` : nothing}
                <div class="box-figures">
                  <span class="count">${count}</span>
                  <span class="share">${share}</span>
                </div>
                <x-2350307-dashboar-dashboard-boilerplate-progress-meter
                  .value=${barPercent(box.pct)}
                  .max=${100}
                  tone=${tone}
                  size="sm"
                  label=${i18n.getMessage('{0}: {1}', [box.label ?? '', share])}
                  value-text=${share}
                ></x-2350307-dashboar-dashboard-boilerplate-progress-meter>
              </div>`;
            })}
          </div>
        </div>`;
      })}
    </div></div>`;
  }
}
