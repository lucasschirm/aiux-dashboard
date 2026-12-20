import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';

let instances = 0;

// Focus ring for the input. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Single-line lookup for an identifier (conversation sys_id, record number):
 * a badge, a monospace input and a submit button in one bordered box. Enter
 * or the button submits the trimmed value; an empty value submits nothing.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-id-lookup')
export default class IdLookup extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Accessible label of the input, visually hidden; empty means Identifier')})
  label = '';

  @property({type: String, description: i18n.getMessage('Short tag shown before the input')})
  badge = 'ID';

  @property({type: String, description: i18n.getMessage('Current identifier text')})
  value = '';

  @property({type: String, attribute: 'submit-label', description: i18n.getMessage('Submit button text; empty means Trace')})
  submitLabel = '';

  @property({type: String, attribute: 'form-label', description: i18n.getMessage('Accessible name of the form landmark; empty means Trace a conversation')})
  formLabel = '';

  @property({type: String, description: i18n.getMessage('Inline error for the identifier; empty means no error')})
  error = '';

  _uid = `il-${++instances}`;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* The frame. Tailwind's border utility lacks a border-style fallback in the shadow
       root, so the width and style are set here. */
    .lookup {
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-field);
    }
    .lookup.invalid {
      border-color: var(--color-error);
    }
    /* The error sits under the frame, in the component's own shadow root, so aria-describedby reaches it. */
    /* The message is primary text for contrast on the page surface; the icon carries the error colour (WCAG 1.4.1). */
    .error {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin: 6px 0 0;
      font-size: 13px;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .error-icon {
      flex: none;
      color: var(--color-error);
    }
    @media (forced-colors: active) {
      .lookup.invalid {
        border-color: CanvasText;
      }
      .error,
      .error-icon {
        color: CanvasText;
      }
    }
    /* 44px below the 40rem viewport breakpoint; the device sets it, not this lookup's column width. */
    @media (max-width: 39.99rem) {
      .target {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      input:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _onInput(event) {
    this.value = event.target.value;
  }

  _onSubmit(event) {
    event.preventDefault();
    const value = this.value.trim();
    if (!value) return;
    emit(this, 'dbp-id-lookup:submit', {value});
  }

  render() {
    const id = `${this._uid}-input`;
    const errorId = `${this._uid}-error`;
    const invalid = Boolean(this.error);
    // eslint-disable-next-line @servicenow/aiux-a11y/error-message-has-live-region -- the <p> carries role="alert"
    const errorMessage = invalid ? html`<p id=${errorId} class="error" role="alert"><span class="error-icon" aria-hidden="true">${icon({name: 'triangle-exclamation', size: 'sm'})}</span><span>${this.error}</span></p>` : nothing;
    return html`
      <form
        class="lookup flex items-center gap-2 min-w-0 max-w-full bg-base-100 ps-3 pe-1 py-1 ${invalid ? 'invalid' : ''}"
        aria-label=${this.formLabel || i18n.getMessage('Trace a conversation')}
        @submit=${this._onSubmit}
      >
        ${this.badge ? html`<span class="aiux-badge aiux-badge-sm aiux-badge-neutral shrink-0">${this.badge}</span>` : nothing}
        <label for=${id} class="sr-only">${this.label || i18n.getMessage('Identifier')}</label>
        <input
          id=${id}
          type="text"
          class="target flex-1 min-w-0 h-8 bg-transparent border-0 p-0 font-mono text-[13px] ${FOCUS_RING}"
          autocomplete="off"
          spellcheck="false"
          aria-invalid=${invalid ? 'true' : nothing}
          aria-describedby=${invalid ? errorId : nothing}
          .value=${this.value}
          @input=${this._onInput}
        />
        <button
          type="submit"
          class="target aiux-btn aiux-btn-primary aiux-btn-sm shrink-0 ${FOCUS_RING}"
        >${this.submitLabel || i18n.getMessage('Trace')}</button>
      </form>
      ${errorMessage}
    `;
  }
}
