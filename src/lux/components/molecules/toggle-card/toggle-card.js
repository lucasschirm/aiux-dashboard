import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../atoms/status-dot/status-dot.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for the button. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Whole-card toggle filter: a button with aria-pressed that filters a list
 * (log levels, case topics). It is controlled: the host sets `pressed` in
 * response to `dbp-toggle-card:toggle`. The pressed state also shows a check
 * icon, so it is not conveyed by colour alone.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-toggle-card')
export default class ToggleCard extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Name of the item the card filters')})
  label = '';

  @property({type: Number, description: i18n.getMessage('Count shown as the main number; null shows an em dash')})
  count = null;

  @property({type: String, description: i18n.getMessage('Format of the count: integer, number or compact')})
  format = 'integer';

  @property({type: String, description: i18n.getMessage('Dot colour before the name: success, warning, serious, error, info or primary; empty shows no dot')})
  tone = '';

  @property({type: String, description: i18n.getMessage('Small text above the name, for example Topic 1')})
  eyebrow = '';

  @property({type: String, description: i18n.getMessage('Text under the count, for example conversations')})
  unit = '';

  @property({type: Boolean, description: i18n.getMessage('Whether the filter is on')})
  pressed = false;

  @property({type: String, description: i18n.getMessage('Value sent with the toggle event')})
  value = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
      container-type: inline-size;
    }
    .card {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      width: 100%;
      min-width: 0;
      min-height: 44px;
      margin: 0;
      padding: 12px 14px;
      font: inherit;
      text-align: start;
      color: var(--color-text-primary);
      background: var(--color-base-100);
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
      box-shadow: var(--shadow-sm);
      cursor: pointer;
    }
    .card:hover {
      border-color: var(--color-border-default);
    }
    /* The topic variant (with an eyebrow) is the larger card from the Analytics board. */
    .card.topic {
      padding: 14px 16px;
    }
    .topic .count {
      font-size: 26px;
      line-height: 32px;
    }
    .card[aria-pressed='true'] {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 1px var(--color-primary), var(--shadow-sm);
      background: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
    }
    .top {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      max-width: 100%;
    }
    .eyebrow {
      font-size: 11px;
      line-height: 14px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .name {
      min-width: 0;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--color-text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .check {
      flex: none;
      color: var(--color-primary);
    }
    .count {
      font-size: 24px;
      line-height: 30px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .unit {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    @media (forced-colors: active) {
      .card {
        forced-color-adjust: none;
        background: Canvas;
        color: CanvasText;
        border-color: ButtonBorder;
        box-shadow: none;
      }
      .card[aria-pressed='true'] {
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
      .card *,
      .card[aria-pressed='true'] * {
        color: inherit;
      }
    }
  `;

  _onClick() {
    emit(this, 'dbp-toggle-card:toggle', {value: this.value, pressed: !this.pressed});
  }

  render() {
    const pressed = this.pressed === true;
    const countText = formatValue(this.count, this.format);
    const classes = {card: true, 'aiux-card': true, topic: Boolean(this.eyebrow)};
    for (const name of FOCUS_RING.split(' ')) classes[name] = true;
    return html`<button
      type="button"
      class=${classMap(classes)}
      aria-pressed=${pressed ? 'true' : 'false'}
      @click=${this._onClick}
    >
      ${this.eyebrow ? html`<span class="eyebrow">${this.eyebrow}</span>` : nothing}
      <span class="top">
        ${this.tone ? html`<x-2350307-dashboar-dashboard-boilerplate-status-dot tone=${this.tone}></x-2350307-dashboar-dashboard-boilerplate-status-dot>` : nothing}
        <span class="name" title=${this.label || nothing}>${this.label}</span>
        ${pressed ? icon({name: 'check', size: 'xs'}) : nothing}
      </span>
      <span class="count">${countText}</span>
      ${this.unit ? html`<span class="unit">${this.unit}</span>` : nothing}
    </button>`;
  }
}
