import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../atoms/avatar/avatar.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';

let instances = 0;

/**
 * Single-value combobox with a listbox popup (APG combobox pattern). The popup
 * opens once the query reaches `minChars` characters or on ArrowDown, and filters
 * the options by label and description. Focus stays in the input; the active
 * option is announced through aria-activedescendant.
 *
 * With an option selected, the input shows its label as selected text, so the
 * first key replaces it. Entering the box (click, Tab) or ArrowDown then lists
 * every option with the current one checked. Focus moved from code selects the
 * label but leaves the list closed.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-combobox')
export default class Combobox extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible label above the input')})
  label = '';

  @property({type: Array, description: i18n.getMessage('Options as {value, label, description?, avatar?} objects; avatar is true or an image URL')})
  options = [];

  @property({type: String, description: i18n.getMessage('Value of the selected option')})
  value = '';

  @property({type: Number, attribute: 'min-chars', description: i18n.getMessage('Characters needed before the list opens')})
  minChars = 2;

  @property({type: String, description: i18n.getMessage('Placeholder text shown in the empty input')})
  placeholder = '';

  @property({type: String, attribute: 'no-match-text', description: i18n.getMessage('Text shown when nothing matches; empty uses the default message')})
  noMatchText = '';

  @state() _query = '';

  @state() _open = false;

  @state() _active = 0;

  // True while the list shows every option instead of the matches of the query.
  @state() _all = false;

  // True while the user is typing; a value change then leaves the typed text alone.
  _editing = false;

  // Set when the keyboard or an opening list moved the active option, so it is scrolled into view.
  _reveal = false;

  _uid = `cb-${++instances}`;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
      position: relative;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    :focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .cb-label {
      display: block;
      margin-bottom: 4px;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-base-content);
      overflow-wrap: anywhere;
    }
    .cb-field {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      min-width: 0;
      padding-inline: 12px;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      color: var(--color-text-tertiary);
    }
    .cb-input {
      flex: 1 1 auto;
      min-width: 0;
      min-height: 38px;
      border: 0;
      outline: none;
      background: transparent;
      color: var(--color-base-content);
      font: inherit;
      font-size: 0.875rem;
    }
    .cb-field:has(.cb-input:focus-visible) {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .cb-list {
      position: absolute;
      inset-inline: 0;
      z-index: 30;
      margin: 4px 0 0;
      padding: 4px;
      max-height: 280px;
      overflow-y: auto;
      list-style: none;
      background: var(--color-base-100);
      border: 1px solid var(--color-border-subtle);
      border-radius: 8px;
      box-shadow: 0 8px 24px color-mix(in oklab, black 20%, transparent);
    }
    .cb-list[hidden] {
      display: none;
    }
    .cb-option {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 36px;
      padding: 4px 8px;
      border-radius: 6px;
      color: var(--color-base-content);
      font-size: 0.8125rem;
      cursor: pointer;
    }
    .cb-option.is-active {
      background: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
    }
    .cb-check {
      display: inline-flex;
      flex: none;
      margin-inline-start: auto;
      color: var(--color-primary);
    }
    .cb-sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .cb-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .cb-name,
    .cb-desc {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cb-desc {
      color: var(--color-text-secondary);
      font-size: 0.75rem;
    }
    .cb-empty {
      margin: 6px 0 0;
      font-size: 0.8125rem;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    /* Touch targets: 44px rows and input below the 40rem viewport breakpoint (never the container). */
    @media (max-width: 39.99rem) {
      .cb-field {
        min-height: 44px;
      }
      .cb-input {
        min-height: 42px;
      }
      .cb-option {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .cb-option.is-active {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
      }
      .cb-option.is-active .cb-desc,
      .cb-option.is-active .cb-check {
        color: SelectedItemText;
      }
    }
  `;

  willUpdate(changed) {
    // Show the selected option's label unless the user is typing.
    if ((changed.has('value') || changed.has('options')) && !this._editing) {
      this._query = this._selectedLabel();
    }
  }

  _selectedLabel() {
    const options = Array.isArray(this.options) ? this.options : [];
    return options.find((option) => option.value === this.value)?.label ?? '';
  }

  updated(changed) {
    super.updated(changed);
    const input = this.renderRoot.querySelector('.cb-input');
    // A closed, unedited box that has focus keeps its label selected, so typing replaces it. Focus can
    // arrive before a new value renders (the Feed page moves it here), so this also runs after the render.
    const textChanged = ['_query', '_open', 'value', 'options'].some((key) => changed.has(key));
    if (textChanged && this.renderRoot.activeElement === input) this._selectText(input);
    if (this._reveal) {
      this._reveal = false;
      this._scrollToActive();
    }
  }

  _selectText(input) {
    if (!this._open && !this._editing && this._selectedLabel()) input.select();
  }

  // Scrolls the list only, never the page.
  _scrollToActive() {
    const list = this.renderRoot.querySelector('.cb-list');
    const option = list?.querySelector('.is-active');
    if (!option) return;
    const bottom = option.offsetTop + option.offsetHeight;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }

  // True when the input still shows the label of a selected option.
  _unedited() {
    return !this._editing && Boolean(this._selectedLabel());
  }

  // Lists every option, with the current one active.
  _openAll() {
    const options = Array.isArray(this.options) ? this.options : [];
    this._all = true;
    this._open = true;
    this._active = Math.max(0, options.findIndex((option) => option.value === this.value));
    this._reveal = true;
  }

  // Options that match the query; nothing until the query reaches minChars.
  _matches() {
    const query = this._query.trim().toLocaleLowerCase();
    const options = Array.isArray(this.options) ? this.options : [];
    if (this._all) return options;
    if (query.length < this.minChars) return [];
    return options.filter(
      (option) =>
        String(option.label).toLocaleLowerCase().includes(query) ||
        String(option.description ?? '').toLocaleLowerCase().includes(query)
    );
  }

  _activeIndex(count) {
    return Math.max(0, Math.min(this._active, count - 1));
  }

  _pick(option) {
    const current = option.value === this.value;
    this._query = option.label;
    this._editing = false;
    this._open = false;
    if (current) return;
    this.value = option.value;
    emit(this, 'dbp-combobox:select', {value: option.value});
  }

  _onInput(event) {
    this._query = event.target.value;
    this._editing = true;
    this._all = false;
    this._open = this._query.trim().length >= this.minChars;
    this._active = 0;
  }

  _onFocus(event) {
    this._selectText(event.target);
  }

  // Tab into the box opens the full list. The key is released on the box it moved focus to,
  // which focus moved from code never does.
  _onKeyup(event) {
    if (event.key === 'Tab' && !this._open && this._unedited()) this._openAll();
  }

  // Chrome collapses a selection that is pressed on after the click, unless the click changes it. So a
  // primary press on a focused box drops the selection, and the click's select() is then a change.
  _onMousedown(event) {
    if (this._open || !this._unedited()) return;
    const input = event.target;
    if (event.button === 0 && this.renderRoot.activeElement === input) {
      event.preventDefault();
      input.setSelectionRange(0, 0);
    }
    // Another button, or a press released outside the box, gives no click: the release selects instead.
    window.addEventListener(
      'mouseup',
      (release) => {
        if (release.button === 0 && release.composedPath()[0] === input) return;
        if (this.renderRoot.activeElement === input) this._selectText(input);
      },
      {once: true}
    );
  }

  // Some platforms open the context menu without ever reporting the release.
  _onContextMenu(event) {
    this._selectText(event.target);
  }

  // A click on a closed, unedited box opens the full list and keeps the label selected. With the
  // list open the browser places the cursor as usual.
  _onClick(event) {
    if (this._open || !this._unedited()) return;
    this._openAll();
    event.target.select();
  }

  _onKeydown(event) {
    if (event.isComposing) return;
    const matches = this._matches();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this._reveal = true;
      if (!this._open && this._unedited()) {
        this._openAll();
      } else if (!this._open) {
        this._all = false;
        this._open = true;
        this._active = 0;
      } else if (matches.length) {
        this._active = Math.min(this._activeIndex(matches.length) + 1, matches.length - 1);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this._reveal = true;
      this._active = Math.max(this._activeIndex(matches.length) - 1, 0);
    } else if (event.key === 'Enter') {
      if (this._open && matches.length) {
        event.preventDefault();
        this._pick(matches[this._activeIndex(matches.length)]);
      }
    } else if (event.key === 'Escape') {
      const restore = Boolean(this._selectedLabel()) && this._editing;
      if (this._open || restore) {
        event.preventDefault();
        this._open = false;
      }
      // With a selection, Escape also brings its label back, selected. The text may not have changed,
      // so no render would select it.
      if (this._selectedLabel()) {
        this._editing = false;
        this._query = this._selectedLabel();
        this._selectText(event.target);
      }
    }
  }

  _onBlur() {
    this._open = false;
    this._editing = false;
    this._query = this._selectedLabel();
  }

  /* eslint-disable @servicenow/aiux-a11y/interactive-supports-focus, @servicenow/aiux-a11y/no-noninteractive-to-interactive-role, @servicenow/aiux-a11y/click-events-have-key-events, @servicenow/aiux-a11y/prefer-semantic-elements, @servicenow/aiux-a11y/option-requires-listbox-parent -- APG combobox: focus stays on the input via aria-activedescendant; the listbox and options are not focusable */
  render() {
    const inputId = `${this._uid}-input`;
    const listId = `${this._uid}-list`;
    const matches = this._matches();
    const showList = this._open && matches.length > 0;
    const showNoMatch = this._open && matches.length === 0 && this._query.trim().length >= this.minChars;
    const active = showList ? this._activeIndex(matches.length) : -1;
    const noMatch = this.noMatchText || i18n.getMessage('No matches for "{0}"', [this._query.trim()]);
    return html`
      <label class="cb-label" for=${inputId}>${this.label}</label>
      <div class="cb-field">
        ${icon({name: 'magnifying-glass', size: 'sm'})}
        <input
          id=${inputId}
          class="cb-input"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          aria-expanded=${showList ? 'true' : 'false'}
          aria-controls=${listId}
          aria-activedescendant=${active >= 0 ? `${this._uid}-opt-${active}` : nothing}
          placeholder=${this.placeholder || nothing}
          .value=${this._query}
          @input=${this._onInput}
          @keydown=${this._onKeydown}
          @keyup=${this._onKeyup}
          @mousedown=${this._onMousedown}
          @contextmenu=${this._onContextMenu}
          @click=${this._onClick}
          @focus=${this._onFocus}
          @blur=${this._onBlur}
        />
      </div>
      <ul id=${listId} class="cb-list" role="listbox" aria-label=${this.label || nothing} ?hidden=${!showList}
        @mousedown=${(event) => event.preventDefault()}
      >
        ${matches.map((option, index) => {
          const avatarSrc = typeof option.avatar === 'string' ? safeHref(option.avatar) : undefined;
          const current = option.value === this.value;
          return html`<li
            id=${`${this._uid}-opt-${index}`}
            role="option"
            aria-selected=${index === active ? 'true' : 'false'}
            class=${classMap({'cb-option': true, 'is-active': index === active})}
            @mousemove=${() => (this._active = index)}
            @click=${() => this._pick(option)}
          >
            ${option.avatar
              ? html`<x-2350307-dashboar-dashboard-boilerplate-avatar name=${option.label} size="sm" src=${avatarSrc || nothing}></x-2350307-dashboar-dashboard-boilerplate-avatar>`
              : nothing}
            <span class="cb-text">
              <span class="cb-name" title=${option.label}>${option.label}</span>
              ${option.description ? html`<span class="cb-desc" title=${option.description}>${option.description}</span>` : nothing}
            </span>
            ${current
              ? html`<span class="cb-check">${icon({name: 'check', size: 'sm'})}<span class="cb-sr">${i18n.getMessage('Current selection')}</span></span>`
              : nothing}
          </li>`;
        })}
      </ul>
      ${showNoMatch ? html`<p class="cb-empty" role="status">${noMatch}</p>` : nothing}
    `;
  }
  /* eslint-enable @servicenow/aiux-a11y/interactive-supports-focus, @servicenow/aiux-a11y/no-noninteractive-to-interactive-role, @servicenow/aiux-a11y/click-events-have-key-events, @servicenow/aiux-a11y/prefer-semantic-elements, @servicenow/aiux-a11y/option-requires-listbox-parent */
}
