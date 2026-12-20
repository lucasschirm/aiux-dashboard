import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../../atoms/status-badge/status-badge.js';
import '../../atoms/icon-button/icon-button.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

let instances = 0;

/**
 * Chips for a list of strings, with an inline input that filters suggestions. The
 * suggestion list follows the combobox pattern. Backspace on an empty input moves
 * focus to the last chip's remove button; removing a chip keeps focus in the list.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-tag-input')
export default class TagInput extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible label above the field')})
  label = '';

  @property({type: Array, description: i18n.getMessage('Selected tags, in order')})
  value = [];

  @property({type: Array, description: i18n.getMessage('Suggested tags the input filters')})
  suggestions = [];

  @property({type: String, description: i18n.getMessage('Placeholder text of the input')})
  placeholder = '';

  @property({type: Number, description: i18n.getMessage('Maximum number of tags; 0 means unlimited')})
  max = 0;

  @property({type: Boolean, description: i18n.getMessage('Mark the field as required')})
  required = false;

  @property({type: String, description: i18n.getMessage('Error message; marks the field invalid')})
  error = '';

  @property({type: String, description: i18n.getMessage('Help text shown below the field')})
  hint = '';

  @state() _query = '';

  @state() _open = false;

  @state() _active = 0;

  _uid = `ti-${++instances}`;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    :focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Same label type as text-field and select-field (the packaged aiux-label). */
    .ti-label {
      display: block;
      min-width: 0;
      max-width: 100%;
      margin-bottom: 4px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .ti-label.is-error,
    .ti-error {
      color: var(--color-error);
    }
    .ti-error,
    .ti-hint {
      margin: 4px 0 0;
      font-size: 0.75rem;
      overflow-wrap: anywhere;
    }
    .ti-hint {
      color: var(--color-text-tertiary);
    }
    .ti-box.is-error {
      border-color: var(--color-error);
    }
    .ti-box {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-height: 40px;
      padding: 4px 8px;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      cursor: text;
    }
    .ti-chip {
      display: inline-flex;
      align-items: center;
      min-width: 0;
      max-width: 100%;
      gap: 2px;
      padding-inline-start: 0;
    }
    .ti-chip x-2350307-dashboar-dashboard-boilerplate-status-badge {
      min-width: 0;
    }
    .ti-input {
      flex: 1 1 120px;
      min-width: 80px;
      min-height: 30px;
      border: 0;
      outline: none;
      background: transparent;
      color: var(--color-base-content);
      font: inherit;
      font-size: 0.875rem;
    }
    .ti-box:has(.ti-input:focus-visible) {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .ti-input::placeholder {
      color: var(--color-text-tertiary);
    }
    .ti-list {
      position: absolute;
      inset-inline: 0;
      top: 100%;
      z-index: 30;
      margin: 4px 0 0;
      padding: 4px;
      max-height: 240px;
      overflow-y: auto;
      list-style: none;
      background: var(--color-base-100);
      border: 1px solid var(--color-border-subtle);
      border-radius: 8px;
      box-shadow: 0 8px 24px color-mix(in oklab, black 20%, transparent);
    }
    .ti-list[hidden] {
      display: none;
    }
    .ti-option {
      min-height: 32px;
      display: flex;
      align-items: center;
      padding: 0 8px;
      border-radius: 6px;
      font-size: 0.8125rem;
      color: var(--color-base-content);
      cursor: pointer;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ti-option.is-active {
      background: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
    }
    .ti-limit {
      margin: 6px 0 0;
      font-size: 0.75rem;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    /* Touch targets follow the viewport (device size), never the component width. */
    @media (max-width: 39.99rem) {
      .ti-input {
        min-height: 44px;
      }
      .ti-option {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .ti-option.is-active {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
      }
    }
  `;

  _available() {
    const suggestions = Array.isArray(this.suggestions) ? this.suggestions : [];
    const selected = new Set(this.value ?? []);
    const query = this._query.trim().toLocaleLowerCase();
    return suggestions.filter(
      (suggestion) => !selected.has(suggestion) && String(suggestion).toLocaleLowerCase().includes(query)
    );
  }

  _atMax() {
    return this.max > 0 && (this.value?.length ?? 0) >= this.max;
  }

  _input() {
    return this.renderRoot.querySelector('.ti-input');
  }

  _add(tag) {
    if (this._atMax()) return;
    this.value = [...(this.value ?? []), tag];
    this._query = '';
    this._open = false;
    this._active = 0;
    emit(this, 'dbp-tag-input:change', {value: this.value});
  }

  async _remove(index) {
    this.value = (this.value ?? []).filter((_, position) => position !== index);
    emit(this, 'dbp-tag-input:change', {value: this.value});
    // The removed chip is gone: focus the chip that took its place, else the last chip, else the input.
    await this.updateComplete;
    const removers = this.renderRoot.querySelectorAll('.ti-remove');
    const target = removers[Math.min(index, removers.length - 1)];
    if (target) target.renderRoot?.querySelector('button')?.focus();
    else this._input()?.focus();
  }

  _onInput(event) {
    this._query = event.target.value;
    this._open = true;
    this._active = 0;
  }

  _onKeydown(event) {
    const available = this._available();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this._open) {
        this._open = true;
        this._active = 0;
      } else if (available.length) {
        this._active = Math.min(Math.max(this._active, 0) + 1, available.length - 1);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this._active = Math.max(this._active - 1, 0);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (this._open && available.length) this._add(available[Math.min(this._active, available.length - 1)]);
    } else if (event.key === 'Escape') {
      if (this._open) {
        event.preventDefault();
        this._open = false;
      }
    } else if (event.key === 'Backspace' && this._query === '' && this.value?.length) {
      event.preventDefault();
      const removers = this.renderRoot.querySelectorAll('.ti-remove');
      removers[removers.length - 1]?.renderRoot?.querySelector('button')?.focus();
    }
  }

  _onBlur() {
    this._open = false;
  }

  /* eslint-disable @servicenow/aiux-a11y/interactive-supports-focus, @servicenow/aiux-a11y/no-noninteractive-to-interactive-role, @servicenow/aiux-a11y/click-events-have-key-events, @servicenow/aiux-a11y/prefer-semantic-elements, @servicenow/aiux-a11y/option-requires-listbox-parent -- APG combobox: focus stays on the input via aria-activedescendant; the listbox and options are not focusable */
  render() {
    const inputId = `${this._uid}-input`;
    const listId = `${this._uid}-list`;
    const available = this._available();
    const showList = this._open && !this._atMax() && available.length > 0;
    const active = showList ? Math.min(this._active, available.length - 1) : -1;
    const tags = Array.isArray(this.value) ? this.value : [];
    const errorId = `${this._uid}-error`;
    const hintId = `${this._uid}-hint`;
    const describedBy = [this.error ? errorId : '', this.hint ? hintId : ''].filter(Boolean).join(' ') || nothing;
    return html`
      <label class="aiux-label ti-label ${this.error ? 'is-error' : ''}" for=${inputId}
        >${this.label}${this.required
          ? html`<span aria-hidden="true" title=${i18n.getMessage('Required')}> *</span>`
          : nothing}</label
      >
      <div class="ti-box ${this.error ? 'is-error' : ''}">
        ${tags.map(
          (tag, index) => html`<span class="ti-chip">
            <x-2350307-dashboar-dashboard-boilerplate-status-badge tone="primary" label=${tag}></x-2350307-dashboar-dashboard-boilerplate-status-badge>
            <x-2350307-dashboar-dashboard-boilerplate-icon-button
              class="ti-remove"
              icon="close"
              label=${i18n.getMessage('Remove {0}', [tag])}
              variant="ghost"
              size="xs"
              @dbp-icon-button:click=${() => this._remove(index)}
            ></x-2350307-dashboar-dashboard-boilerplate-icon-button>
          </span>`
        )}
        <input
          id=${inputId}
          class="ti-input"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          aria-expanded=${showList ? 'true' : 'false'}
          aria-controls=${listId}
          aria-activedescendant=${active >= 0 ? `${this._uid}-opt-${active}` : nothing}
          placeholder=${this._atMax() ? nothing : this.placeholder || nothing}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${this.error ? 'true' : nothing}
          aria-describedby=${describedBy}
          .value=${this._query}
          @input=${this._onInput}
          @keydown=${this._onKeydown}
          @blur=${this._onBlur}
        />
        <ul
          id=${listId}
          class="ti-list"
          role="listbox"
          aria-label=${this.label || nothing}
          ?hidden=${!showList}
          @mousedown=${(event) => event.preventDefault()}
        >
          ${available.map(
            (suggestion, index) => html`<li
              id=${`${this._uid}-opt-${index}`}
              role="option"
              aria-selected=${index === active ? 'true' : 'false'}
              class=${classMap({'ti-option': true, 'is-active': index === active})}
              @mouseenter=${() => (this._active = index)}
              @click=${() => this._add(suggestion)}
            >${suggestion}</li>`
          )}
        </ul>
      </div>
      ${this.error ? html`<p id=${errorId} role="alert" class="ti-error">${this.error}</p>` : nothing}
      ${this.hint ? html`<p id=${hintId} class="ti-hint">${this.hint}</p>` : nothing}
      ${this._atMax()
        ? html`<p class="ti-limit" role="status">${Number(this.max) === 1 ? i18n.getMessage('Maximum of 1 tag reached') : i18n.getMessage('Maximum of {0} tags reached', [formatValue(this.max, 'integer')])}</p>`
        : nothing}
    `;
  }
  /* eslint-enable @servicenow/aiux-a11y/interactive-supports-focus, @servicenow/aiux-a11y/no-noninteractive-to-interactive-role, @servicenow/aiux-a11y/click-events-have-key-events, @servicenow/aiux-a11y/prefer-semantic-elements, @servicenow/aiux-a11y/option-requires-listbox-parent */
}
