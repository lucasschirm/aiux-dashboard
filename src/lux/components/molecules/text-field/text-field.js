import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';

let instances = 0;

const INPUT_TYPES = ['text', 'email', 'url'];

// Focus ring for the control. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Labelled single-line or multi-line text field. The label is always visible
 * and wired with `for`. An error replaces the hint for screen readers and
 * marks the field invalid; the message is never colour-only.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-text-field')
export default class TextField extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible label above the field')})
  label = '';

  @property({type: String, description: i18n.getMessage('Field name, reported with each change')})
  name = '';

  @property({type: String, description: i18n.getMessage('Current value')})
  value = '';

  @property({type: String, description: i18n.getMessage('Input type: text, email or url')})
  type = 'text';

  @property({type: Boolean, description: i18n.getMessage('Render a multi-line textarea')})
  multiline = false;

  @property({type: Number, description: i18n.getMessage('Visible rows for a multi-line field')})
  rows = 3;

  @property({type: Boolean, description: i18n.getMessage('Mark the field as required')})
  required = false;

  @property({type: String, description: i18n.getMessage('Placeholder text, never a replacement for the label')})
  placeholder = '';

  @property({type: String, description: i18n.getMessage('Help text shown below the field')})
  hint = '';

  @property({type: String, description: i18n.getMessage('Error message; marks the field invalid')})
  error = '';

  @property({type: Boolean, description: i18n.getMessage('Disabled: the value is shown but cannot be edited')})
  disabled = false;

  @property({type: Boolean, description: i18n.getMessage('Use a monospace font for code-like values')})
  mono = false;

  @property({type: String, description: i18n.getMessage('Size: sm or md')})
  size = 'md';

  _uid = `tf-${++instances}`;

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    /* 44px below the 40rem viewport breakpoint; the device sets it, not this field's column width. */
    @media (max-width: 39.99rem) {
      .target {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .control:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _onInput(event) {
    this.value = event.target.value;
    emit(this, 'dbp-text-field:input', {name: this.name, value: this.value});
  }

  _onChange(event) {
    emit(this, 'dbp-text-field:change', {name: this.name, value: event.target.value});
  }

  render() {
    const id = `${this._uid}-control`;
    const hintId = `${this._uid}-hint`;
    const errorId = `${this._uid}-error`;
    const describedBy = [this.error ? errorId : '', this.hint ? hintId : ''].filter(Boolean).join(' ') || nothing;
    const invalid = this.error ? 'true' : nothing;
    const required = this.required ? 'true' : nothing;
    const placeholder = this.placeholder || nothing;
    const name = this.name || nothing;
    const invalidClass = this.error ? (this.multiline ? 'aiux-textarea-error' : 'aiux-input-error') : '';
    const state = [invalidClass, this.mono ? 'font-mono' : '', 'control target w-full min-w-0', FOCUS_RING]
      .filter(Boolean)
      .join(' ');
    const control = this.multiline
      ? html`<textarea
          id=${id}
          name=${name}
          class="aiux-textarea ${this.size === 'sm' ? 'aiux-textarea-sm' : ''} ${state}"
          rows=${this.rows}
          placeholder=${placeholder}
          ?disabled=${this.disabled}
          aria-required=${required}
          aria-invalid=${invalid}
          aria-describedby=${describedBy}
          .value=${this.value}
          @input=${this._onInput}
          @change=${this._onChange}
        ></textarea>`
      : html`<input
          id=${id}
          name=${name}
          class="aiux-input ${this.size === 'sm' ? 'aiux-input-sm' : 'aiux-input-md'} ${state}"
          type=${INPUT_TYPES.includes(this.type) ? this.type : 'text'}
          placeholder=${placeholder}
          ?disabled=${this.disabled}
          aria-required=${required}
          aria-invalid=${invalid}
          aria-describedby=${describedBy}
          .value=${this.value}
          @input=${this._onInput}
          @change=${this._onChange}
        />`;
    return html`
      <div class="flex flex-col gap-1 min-w-0 max-w-full">
        <label for=${id} class="aiux-label min-w-0 max-w-full whitespace-normal break-words ${this.error ? 'text-error' : ''}"
          >${this.label}${this.required
            ? html`<span class="${this.error ? 'text-error' : ''}" aria-hidden="true" title=${i18n.getMessage('Required')}>*</span>`
            : nothing}</label
        >
        ${control}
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
