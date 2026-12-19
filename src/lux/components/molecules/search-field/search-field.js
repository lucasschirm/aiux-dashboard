import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../atoms/icon-button/icon-button.js';
import {emit} from '../../shared/events.js';

let instances = 0;

// Focus ring for the input. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Search input with a leading search icon and a clear button. Typing emits
 * `input` (debounced when `debounce` is set); the clear button and Escape
 * empty the field and emit `clear`.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-search-field')
export default class SearchField extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Accessible label for the search input')})
  label = '';

  @property({type: Boolean, attribute: 'label-hidden', description: i18n.getMessage('Hide the label visually; it stays available to screen readers')})
  labelHidden = true;

  @property({type: String, description: i18n.getMessage('Current search text')})
  value = '';

  @property({type: String, description: i18n.getMessage('Hint shown while the field is empty')})
  placeholder = '';

  @property({type: Number, description: i18n.getMessage('Milliseconds to wait after typing before emitting input; 0 emits every keystroke')})
  debounce = 0;

  @property({type: Number, description: i18n.getMessage('Maximum number of characters')})
  maxlength = 200;

  @property({type: String, description: i18n.getMessage('Size: sm or md')})
  size = 'sm';

  _uid = `sf-${++instances}`;

  _timer = 0;

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    /* The native search input draws its own clear button; the icon-button replaces it. */
    input::-webkit-search-cancel-button {
      -webkit-appearance: none;
      display: none;
    }
    /* 44px below the 40rem viewport breakpoint; the device sets it, not this field's column width. */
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

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._timer);
    this._timer = 0;
  }

  _onInput(event) {
    this.value = event.target.value;
    const value = this.value;
    clearTimeout(this._timer);
    this._timer = 0;
    if (this.debounce > 0) {
      this._timer = setTimeout(() => {
        this._timer = 0;
        emit(this, 'dbp-search-field:input', {value});
      }, this.debounce);
    } else {
      emit(this, 'dbp-search-field:input', {value});
    }
  }

  _onKeydown(event) {
    // Escape clears only when there is text, so it still closes an enclosing overlay otherwise.
    if (event.key === 'Escape' && this.value) {
      event.preventDefault();
      this._clear();
    }
  }

  _clear() {
    clearTimeout(this._timer);
    this._timer = 0;
    this.value = '';
    emit(this, 'dbp-search-field:clear', {});
    emit(this, 'dbp-search-field:input', {value: ''});
    // The clear button disappears once the field is empty, so focus returns to the input.
    this.renderRoot.querySelector('input')?.focus();
  }

  render() {
    const id = `${this._uid}-input`;
    const sizeClass = this.size === 'md' ? 'aiux-input-md' : 'aiux-input-sm';
    return html`
      <div class="flex flex-col gap-1 min-w-0 max-w-full">
        <label for=${id} class=${this.labelHidden ? 'sr-only' : 'aiux-label min-w-0 max-w-full whitespace-normal break-words'} title=${this.label || nothing}
          >${this.label}</label
        >
        <div class="aiux-input ${sizeClass} target flex items-center gap-2 w-full min-w-0 max-w-full">
          <span class="shrink-0 text-text-tertiary flex">${icon({name: 'magnifying-glass', size: 'sm'})}</span>
          <input
            id=${id}
            type="search"
            class="target flex-1 min-w-0 h-full bg-transparent border-0 p-0 ${FOCUS_RING}"
            .value=${this.value}
            placeholder=${this.placeholder || nothing}
            maxlength=${this.maxlength}
            autocomplete="off"
            @input=${this._onInput}
            @keydown=${this._onKeydown}
          />
          ${this.value
            ? html`<x-2350307-dashboar-dashboard-boilerplate-icon-button
                icon="close"
                label=${i18n.getMessage('Clear search')}
                variant="ghost"
                size="sm"
                @dbp-icon-button:click=${this._clear}
              ></x-2350307-dashboar-dashboard-boilerplate-icon-button>`
            : nothing}
        </div>
      </div>
    `;
  }
}
