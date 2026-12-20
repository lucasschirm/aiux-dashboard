import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for each option. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const BUTTON_SIZE = {xs: 'aiux-btn-xs', sm: 'aiux-btn-sm', md: ''};
const TABS_SIZE = {xs: 'aiux-tabs-xs', sm: 'aiux-tabs-sm', md: 'aiux-tabs-md'};

/**
 * One-of-many choice shown as a group of toggle buttons. Exactly one option is
 * pressed (`aria-pressed`); Tab moves between options and Space or Enter
 * presses one. When `value` matches no option, the first option is pressed.
 * Choosing the pressed option emits nothing.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-segmented-control')
export default class SegmentedControl extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Accessible name of the group')})
  label = '';

  @property({type: Array, description: i18n.getMessage('Options as {value, label, icon?, count?} objects')})
  options = [];

  @property({type: String, description: i18n.getMessage('Value of the pressed option; an unknown value presses the first option')})
  value = '';

  @property({type: String, description: i18n.getMessage('Look: box (tabs) or join (button group)')})
  look = 'box';

  @property({type: String, description: i18n.getMessage('Size: xs, sm or md')})
  size = 'sm';

  @property({type: Boolean, attribute: 'icon-only', description: i18n.getMessage('Show only the icons; each option keeps its label as name and tooltip')})
  iconOnly = false;

  @property({type: Boolean, description: i18n.getMessage('Full width: the options share the row equally')})
  stretch = false;

  static styles = css`
    /* No container-type here: it gave the host zero intrinsic width in flex and shrink-to-fit parents. */
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .group {
      max-width: 100%;
      min-width: 0;
    }
    /* Long labels truncate inside their option instead of setting the option's minimum width. */
    .option .label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .option.flex-1 {
      flex: 1 1 0;
      min-width: 0;
    }
    /* 44px options below the 40rem viewport breakpoint; the device sets it, not the host's width. */
    @media (max-width: 39.99rem) {
      .option {
        min-height: 44px;
      }
    }
    /* Pressed join button: the inverse surface, as icon-button uses for pressed. */
    .aiux-join > .option.join-pressed {
      background: var(--color-base-content);
      border-color: var(--color-base-content);
      color: var(--color-base-100);
    }
    /* Forced colours: the pressed option uses the persistent-selection system colours
       (SelectedItem, never Highlight). Unpressed bare buttons keep a visible border. */
    @media (forced-colors: active) {
      .option {
        border: 1px solid ButtonBorder;
      }
      .option[aria-pressed='true'] {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
      .option:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  // The value that is pressed: the matching option, or the first option when none matches.
  _pressedValue() {
    const options = Array.isArray(this.options) ? this.options : [];
    if (options.some((option) => option.value === this.value)) return this.value;
    return options[0]?.value;
  }

  _select(value) {
    if (value === this._pressedValue()) return;
    this.value = value;
    emit(this, 'dbp-segmented-control:change', {value});
  }

  _option(option, join, size, pressedValue) {
    const pressed = option.value === pressedValue;
    const label = option.label ?? option.value;
    const hasCount = option.count !== undefined && option.count !== null && !this.iconOnly;
    const base = join ? `aiux-btn ${BUTTON_SIZE[size]} aiux-join-item` : 'aiux-tab';
    // The pressed option also gets a heavier weight, so the state does not rely on fill colour alone.
    const state = pressed ? `${join ? 'join-pressed aiux-btn-active' : 'aiux-tab-active'} font-semibold` : '';
    const square = this.iconOnly && join ? 'aiux-btn-square' : '';
    return html`<button
      type="button"
      class="option ${base} ${state} ${square} ${this.stretch ? 'flex-1' : ''} ${FOCUS_RING} min-w-0 max-w-full inline-flex items-center gap-1"
      aria-pressed=${pressed ? 'true' : 'false'}
      aria-label=${this.iconOnly ? label : nothing}
      title=${this.iconOnly ? label : nothing}
      @click=${() => this._select(option.value)}
    >
      ${option.icon ? icon({name: option.icon, size: 'sm'}) : nothing}
      ${this.iconOnly
        ? html`<span class="sr-only">${label}</span>`
        : html`<span class="label truncate min-w-0" title=${label}>${label}</span>`}
      ${hasCount
        ? html`<span class="text-text-tertiary">${formatValue(option.count, 'integer')}</span>`
        : nothing}
    </button>`;
  }

  render() {
    const join = this.look === 'join';
    const size = Object.hasOwn(TABS_SIZE, this.size) ? this.size : 'sm';
    const options = Array.isArray(this.options) ? this.options : [];
    const pressedValue = this._pressedValue();
    const groupClass = join
      ? 'aiux-join group flex-wrap'
      : `aiux-tabs aiux-tabs-box ${TABS_SIZE[size]} group flex-wrap`;
    const groupClassFull = this.stretch ? `${groupClass} w-full` : groupClass;
    return html`<div role="group" aria-label=${this.label || nothing} class=${groupClassFull}>
      ${options.map((option) => this._option(option, join, size, pressedValue))}
    </div>`;
  }
}
