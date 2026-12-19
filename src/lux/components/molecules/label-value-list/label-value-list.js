import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {toneVar} from '../../shared/dataviz.js';
import {formatValue} from '../../shared/format.js';

const LAYOUTS = new Set(['grid', 'stack', 'inline']);

/**
 * Definition list of label and value pairs (record facts, stats strips).
 * Grid columns follow the container width: 2 below 40rem, 3 below 64rem and
 * `columns` from 64rem. The label truncates with its full text in title.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-label-value-list')
export default class LabelValueList extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Pairs as {label, value, format, valueText, tone, mono, title} objects')})
  items = [];

  @property({type: String, description: i18n.getMessage('Layout: grid, stack or inline')})
  layout = 'grid';

  @property({type: Number, description: i18n.getMessage('Grid columns from 64rem up (2 below 40rem, 3 below 64rem)')})
  columns = 6;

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
    dl {
      margin: 0;
      min-width: 0;
    }
    .pair {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    dt {
      min-width: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    dd {
      margin: 0;
      min-width: 0;
      font-size: 14px;
      line-height: 20px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    dd.mono {
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 500;
    }
    .empty {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-tertiary);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px 16px;
    }
    /* Grid values are the headline facts (18px); stack and inline keep 14px. */
    .grid dd {
      font-size: 18px;
      line-height: 24px;
      font-weight: 600;
    }
    @container (min-width: 40rem) {
      .grid {
        grid-template-columns: repeat(min(3, var(--lvl-cols)), minmax(0, 1fr));
      }
    }
    @container (min-width: 64rem) {
      .grid {
        grid-template-columns: repeat(var(--lvl-cols), minmax(0, 1fr));
      }
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .stack .pair {
      flex-direction: row;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .stack dt {
      flex: 1 1 auto;
    }
    .stack dd {
      flex: 0 1 auto;
      text-align: end;
    }
    .inline {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
    }
    .inline .pair {
      flex-direction: row;
      align-items: baseline;
      gap: 6px;
      min-width: 0;
      max-width: 100%;
    }
  `;

  render() {
    const items = Array.isArray(this.items) ? this.items : [];
    if (items.length === 0) {
      return html`<p class="empty">${i18n.getMessage('No values')}</p>`;
    }
    const layout = LAYOUTS.has(this.layout) ? this.layout : 'grid';
    const columns = Math.min(12, Math.max(1, Math.trunc(Number(this.columns)) || 6));
    return html`<div class="root"><dl class=${layout} style=${styleMap({'--lvl-cols': String(columns)})}>
      ${items.map((item) => {
        const label = item?.label ?? '';
        const shown = item?.valueText || formatValue(item?.value ?? null, item?.format || 'number');
        const tone = item?.tone ? toneVar(item.tone) : nothing;
        return html`<div class="pair">
          <dt title=${item?.title || label || nothing}>${label}</dt>
          <dd
            class=${item?.mono ? 'mono' : nothing}
            style=${tone === nothing ? nothing : `color: ${tone}`}
            title=${item?.title || nothing}
          >
            ${shown}
          </dd>
        </div>`;
      })}
    </dl></div>`;
  }
}
