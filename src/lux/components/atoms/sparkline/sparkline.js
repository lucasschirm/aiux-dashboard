import {html, svg, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {areaPath, linePath} from '../../shared/chart-math.js';
import {datavizTokens, markTone} from '../../shared/dataviz.js';

// Fixed viewBox; the SVG stretches to its box and the stroke is non-scaling.
const BOX = {width: 120, height: 32, pad: 2};

/**
 * Inline trend line for a KPI or table row. Decorative unless labelled; the
 * optional caption gives visible text under the line.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-sparkline')
export default class Sparkline extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Numbers drawn left to right; an empty list draws nothing')})
  values = [];

  @property({type: String, description: i18n.getMessage('Colour: series-1 to series-8, critical, muted')})
  tone = 'series-1';

  @property({type: Boolean, description: i18n.getMessage('Fill the area under the line at low opacity')})
  area = false;

  @property({type: String, description: i18n.getMessage('Accessible name; empty marks the chart decorative')})
  label = '';

  @property({type: String, description: i18n.getMessage('Visible text under the chart; empty shows none')})
  caption = '';

  static styles = [
    datavizTokens,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      svg {
        display: block;
        width: 100%;
        height: var(--dbp-sparkline-height, 2.25rem);
      }

      .area {
        opacity: 0.12;
      }

      .line {
        fill: none;
        stroke-width: 2;
        stroke-linejoin: round;
        stroke-linecap: round;
      }

      .caption {
        display: block;
        margin-top: 0.25rem;
        font-size: 0.875rem;
        overflow-wrap: anywhere;
        color: var(--color-text-secondary);
      }

      @media (forced-colors: active) {
        .area,
        .line {
          forced-color-adjust: none;
        }
      }
    `
  ];

  render() {
    const color = markTone(this.tone);
    const line = linePath(this.values, BOX);
    const fill = this.area ? areaPath(this.values, BOX) : '';
    const named = Boolean(this.label);
    return html`
      <svg
        viewBox="0 0 ${BOX.width} ${BOX.height}"
        preserveAspectRatio="none"
        focusable="false"
        role=${named ? 'img' : nothing}
        aria-label=${named ? this.label : nothing}
        aria-hidden=${named ? nothing : 'true'}
      >
        ${fill ? svg`<path class="area" d=${fill} style=${styleMap({fill: color})}></path>` : nothing}
        ${line
          ? svg`<path
              class="line"
              d=${line}
              style=${styleMap({stroke: color})}
              vector-effect="non-scaling-stroke"
            ></path>`
          : nothing}
      </svg>
      ${this.caption ? html`<span class="caption">${this.caption}</span>` : nothing}
    `;
  }
}
