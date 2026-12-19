import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {formatValue} from '../../shared/format.js';

const DIRECTION_ICON = {up: 'arrow-up', down: 'arrow-down', flat: 'minus'};

// Colour follows sentiment (is the change good or bad for the user), not
// direction: a falling latency is good news. Classes match the Overview board.
const SENTIMENT_CLASS = {good: 'lux-delta-up', bad: 'lux-delta-down', neutral: 'lux-delta-flat'};

/**
 * Change against a comparison period: an arrow, a formatted value, and a
 * screen-reader direction word, so the change is not conveyed by colour alone.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-delta-indicator')
export default class DeltaIndicator extends AIUXElement {
  @property({type: Number, description: i18n.getMessage('Raw change value; null shows an em dash')})
  value = null;

  @property({type: String, description: i18n.getMessage('Format: percent, number, integer, points, currency or compact')})
  format = 'percent';

  @property({type: String, attribute: 'value-text', description: i18n.getMessage('Preformatted text shown instead of the value')})
  valueText = '';

  @property({type: String, description: i18n.getMessage('Direction of the change: up, down or flat')})
  direction = 'flat';

  @property({type: String, description: i18n.getMessage('Whether the change is good, bad or neutral for the user: good, bad or neutral')})
  sentiment = 'neutral';

  @property({type: String, description: i18n.getMessage('Comparison period shown as a tooltip, for example the previous 28 days')})
  comparison = '';

  static styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      min-width: 0;
      vertical-align: middle;
    }
    .lux-delta {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-width: 0;
      max-width: 100%;
      font-size: 12px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .lux-delta-up {
      color: var(--color-success);
    }
    .lux-delta-down {
      color: var(--color-error);
    }
    .lux-delta-flat {
      color: var(--color-text-tertiary);
    }
    .lux-delta-text {
      min-width: 0;
      overflow-wrap: anywhere;
    }
  `;

  render() {
    const direction = DIRECTION_ICON[this.direction] ? this.direction : 'flat';
    const sentiment = SENTIMENT_CLASS[this.sentiment] ? this.sentiment : 'neutral';
    const directionText = {
      up: i18n.getMessage('Up'),
      down: i18n.getMessage('Down'),
      flat: i18n.getMessage('No change')
    }[direction];
    const text = this.valueText || formatValue(this.value, this.format);
    const classes = {'lux-delta': true, [SENTIMENT_CLASS[sentiment]]: true};
    return html`<span class=${classMap(classes)} title=${this.comparison || nothing}>
      <span class="sr-only">${directionText} </span>
      ${icon({name: DIRECTION_ICON[direction], size: 'xs'})}
      <span class="lux-delta-text">${text}</span>
    </span>`;
  }
}
