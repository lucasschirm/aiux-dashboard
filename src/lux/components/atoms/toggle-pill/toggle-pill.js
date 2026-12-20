import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

/**
 * Quick filter chip. In toggle mode it is a button with aria-pressed; in radio
 * mode it has role="radio" and aria-checked, for a single-select group. The
 * component is controlled: a click emits the requested state and `pressed`
 * changes only when the host sets it.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-toggle-pill')
export default class TogglePill extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible chip text')})
  label = '';

  @property({type: Number, description: i18n.getMessage('Optional result count shown after the label')})
  count = null;

  @property({type: Boolean, description: i18n.getMessage('Pressed (toggle) or checked (radio) state')})
  pressed = false;

  @property({type: String, description: i18n.getMessage('Value sent with the toggle event')})
  value = '';

  @property({type: String, attribute: 'role-mode', description: i18n.getMessage('Semantics: toggle (aria-pressed) or radio (aria-checked)')})
  roleMode = 'toggle';

  @property({type: Boolean, attribute: false, description: i18n.getMessage('Set by the parent group as a property: false takes the chip out of the Tab order')})
  tabStop = true;

  static styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    :focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Counts are muted; a selected pill inherits its primary-content colour. */
    .pill-count {
      color: var(--color-text-secondary);
    }
    .pill-count.on-selected {
      color: inherit;
    }
    /* Touch targets: at least 44px tall below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      .target {
        min-height: 44px;
      }
    }
    /* Forced colours: a selected pill uses SelectedItem (never Highlight, which is for
       hover and keyboard position); its count inherits SelectedItemText. */
    @media (forced-colors: active) {
      :focus-visible {
        outline-color: Highlight;
      }
      .selected {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
    }
  `;

  // Focuses the chip's button, so a group can move focus to a chip without reaching into its shadow root.
  focus(options) {
    this.renderRoot.querySelector('button')?.focus(options);
  }

  handleClick() {
    // A radio never unchecks itself: a click on a checked radio requests the same state.
    const pressed = this.roleMode === 'radio' ? true : !this.pressed;
    emit(this, 'dbp-toggle-pill:toggle', {value: this.value, pressed});
  }

  render() {
    const isRadio = this.roleMode === 'radio';
    const hasCount = typeof this.count === 'number' && Number.isFinite(this.count);
    const classes = {
      'aiux-pill': true,
      'aiux-pill-primary': this.pressed,
      selected: this.pressed,
      target: true,
      'max-w-full': true
    };
    const countClasses = {'pill-count': true, 'on-selected': this.pressed};
    return html`<button
      type="button"
      class=${classMap(classes)}
      role=${isRadio ? 'radio' : nothing}
      aria-checked=${isRadio ? String(this.pressed) : nothing}
      aria-pressed=${isRadio ? nothing : String(this.pressed)}
      tabindex=${this.tabStop ? nothing : '-1'}
      @click=${this.handleClick}
    >
      <span class="truncate min-w-0" title=${this.label || nothing}>${this.label}</span>
      ${hasCount
        ? html`<span class=${classMap(countClasses)} aria-hidden="true">${formatValue(this.count, 'integer')}</span>
            <span class="sr-only">${this.count === 1 ? i18n.getMessage('1 result') : i18n.getMessage('{0} results', [formatValue(this.count, 'integer')])}</span>`
        : nothing}
    </button>`;
  }
}
