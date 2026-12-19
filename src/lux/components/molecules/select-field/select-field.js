import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../help-popover/help-popover.js';
import {emit} from '../../shared/events.js';

let instances = 0;

// Focus ring for the control. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Labelled native select for choosing one value from a short list. An optional
 * `info` string adds a help popover beside the label. Error and hint are wired
 * like the text field.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-select-field')
export default class SelectField extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible label above the field')})
  label = '';

  @property({type: String, description: i18n.getMessage('Field name, reported with each change')})
  name = '';

  @property({type: String, description: i18n.getMessage('Selected option value')})
  value = '';

  @property({type: Array, description: i18n.getMessage('Options as {value, label, disabled?} objects')})
  options = [];

  @property({type: String, description: i18n.getMessage('Text of a blank first option; empty means no placeholder')})
  placeholder = '';

  @property({type: Boolean, description: i18n.getMessage('Mark the field as required')})
  required = false;

  @property({type: String, description: i18n.getMessage('Help text shown below the field')})
  hint = '';

  @property({type: String, description: i18n.getMessage('Error message; marks the field invalid')})
  error = '';

  @property({type: String, description: i18n.getMessage('Explanation shown in a help popover beside the label; empty hides it')})
  info = '';

  @property({type: Boolean, description: i18n.getMessage('Disabled: the value is shown but cannot be changed')})
  disabled = false;

  @property({type: String, description: i18n.getMessage('Size: sm or md')})
  size = 'md';

  _uid = `sel-${++instances}`;

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    /* The platform's base-select rendering ignores end padding, so the selected text runs
       under the chevron. Auto appearance honours the padding and clips with an ellipsis. */
    select {
      appearance: auto;
      background-image: none;
    }
    /* 44px below the 40rem viewport breakpoint; the device sets it, not this field's column width. */
    @media (max-width: 39.99rem) {
      .target {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      select:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _onChange(event) {
    this.value = event.target.value;
    emit(this, 'dbp-select-field:change', {name: this.name, value: this.value});
  }

  render() {
    const id = `${this._uid}-control`;
    const hintId = `${this._uid}-hint`;
    const errorId = `${this._uid}-error`;
    const describedBy = [this.error ? errorId : '', this.hint ? hintId : ''].filter(Boolean).join(' ') || nothing;
    const options = Array.isArray(this.options) ? this.options : [];
    const sizeClass = this.size === 'sm' ? 'aiux-select-sm' : 'aiux-select-md';
    const errorClass = this.error ? 'aiux-select-error' : '';
    return html`
      <div class="flex flex-col gap-1 min-w-0 max-w-full">
        <div class="flex items-center gap-1 min-w-0">
          <label for=${id} class="aiux-label min-w-0 max-w-full whitespace-normal break-words ${this.error ? 'text-error' : ''}"
            >${this.label}${this.required
              ? html`<span class="${this.error ? 'text-error' : ''}" aria-hidden="true" title=${i18n.getMessage('Required')}>*</span>`
              : nothing}</label
          >
          ${this.info
            ? html`<x-2350307-dashboar-dashboard-boilerplate-help-popover
                class="shrink-0"
                heading=${this.label}
                body=${this.info}
                size="xs"
                trigger-label=${i18n.getMessage('About {0}', [this.label])}
              ></x-2350307-dashboar-dashboard-boilerplate-help-popover>`
            : nothing}
        </div>
        <select
          id=${id}
          name=${this.name || nothing}
          class="aiux-select ${sizeClass} ${errorClass} ${FOCUS_RING} w-full min-w-0 max-w-full pe-10 overflow-hidden text-ellipsis whitespace-nowrap target"
          ?disabled=${this.disabled}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${this.error ? 'true' : nothing}
          aria-describedby=${describedBy}
          @change=${this._onChange}
        >
          ${this.placeholder
            ? html`<option value="" .selected=${this.value === ''}>${this.placeholder}</option>`
            : nothing}
          ${options.map(
            (option) => html`<option
              value=${option.value}
              ?disabled=${Boolean(option.disabled)}
              .selected=${option.value === this.value}
              >${option.label}</option
            >`
          )}
        </select>
        ${this.error
          ? html`<p id=${errorId} role="alert" class="text-xs text-error break-words">${this.error}</p>`
          : nothing}
        ${this.hint
          ? html`<p id=${hintId} class="text-xs text-text-tertiary break-words">${this.hint}</p>`
          : nothing}
      </div>
    `;
  }
}
