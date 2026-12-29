import {html, css, isServer, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {keyed} from 'lit/directives/keyed.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../overlay-panel/overlay-panel.js';
import {emit} from '../../shared/events.js';
import {formatValue, resolveLocale} from '../../shared/format.js';
import {scrollRowIntoList} from '../../shared/scroll.js';

// Below 40rem of viewport the control is a button that opens a bottom sheet instead of a field.
const SHEET_QUERY = '(max-width: 39.99rem)';

// The closed field shows this many badges; further picks show as +N.
const MAX_BADGES = 2;

// An overlay scroll bar (the macOS default) takes no width, so it cannot be measured; this covers it.
const OVERLAY_SCROLL_BAR_PX = 16;

/**
 * Multi-select filter.
 *
 * From 40rem of viewport it is a field (APG combobox with a multi-selectable
 * listbox). Closed, it shows up to two removable badges and `+N`; open, a count
 * and a search input. Each pick, removal or clear applies at once. Focus stays
 * in the input while the list is used; the active row is announced through
 * aria-activedescendant and each change through a live region.
 *
 * Below 40rem it is a button that opens a bottom sheet with checkboxes. Changes
 * there are a draft until Done; Escape or a backdrop click discards the draft.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-multi-select')
export default class MultiSelect extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible label; names the control and the sheet')})
  label = '';

  @property({type: Array, description: i18n.getMessage('Options as {value, label, count?} objects')})
  options = [];

  @property({type: Array, description: i18n.getMessage('Selected option values')})
  value = [];

  @property({type: String, attribute: 'all-label', description: i18n.getMessage('Text shown when nothing is selected; empty means All')})
  allLabel = '';

  @property({type: String, description: i18n.getMessage('Control size: sm or md')})
  size = 'md';

  @state() _narrow = false;

  // The list of the wide layout.
  @state() _open = false;

  // Every badge shows instead of the first two.
  @state() _expanded = false;

  // Value of the active row, or null when no row is active.
  @state() _active = null;

  // What the live region says. A new object each time, rendered as new content, so a message that
  // reads like the previous one is announced too.
  @state() _announcement = {text: ''};

  @state() _sheetOpen = false;

  @state() _query = '';

  // Selection being edited in the sheet; it replaces `value` only on Done.
  @state() _draft = [];

  // Set when the keyboard moved the active row, so it is scrolled into view.
  _reveal = false;

  _mql = null;

  // True from connecting server-rendered markup until it has hydrated.
  _hydrating = false;

  _onMql = () => {
    // Hydration needs the server's layout; firstUpdated reads the viewport again.
    if (this._hydrating) return;
    this._narrow = Boolean(this._mql?.matches);
    // The other layout starts closed; the committed selection stays.
    this._sheetOpen = false;
    this._open = false;
    this._expanded = false;
    this._active = null;
    this._query = '';
  };

  // Ids are scoped to the shadow root, and hydration keeps the server's: they must not differ between renders.
  _uid = 'ms';

  connectedCallback() {
    // The server cannot know the viewport, so it sends the field. The first client render must match it.
    const serverRendered = !this.hasUpdated && Boolean(this.shadowRoot?.querySelector('.ms-label'));
    super.connectedCallback();
    if (isServer || this._mql) return;
    this._mql = window.matchMedia(SHEET_QUERY);
    this._mql.addEventListener('change', this._onMql);
    this._hydrating = serverRendered;
    // A client-only element reads the viewport before its first render, so a play function or a first click
    // never sees the wrong layout.
    if (!serverRendered) this._narrow = this._mql.matches;
  }

  firstUpdated(changed) {
    super.firstUpdated?.(changed);
    if (!this._hydrating) return;
    this._hydrating = false;
    this._narrow = Boolean(this._mql?.matches);
  }

  disconnectedCallback() {
    this._mql?.removeEventListener('change', this._onMql);
    this._mql = null;
    super.disconnectedCallback();
  }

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
    .ms-label {
      display: block;
      margin-bottom: 4px;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-base-content);
      overflow-wrap: anywhere;
    }
    /* Server markup is always the field. Below the sheet breakpoint it stays unseen until the sheet trigger
       replaces it; a client-only element never renders it there. Keep in step with SHEET_QUERY. */
    @media (max-width: 39.99rem) {
      .ms-field {
        visibility: hidden;
      }
    }
    .ms-trigger {
      appearance: none;
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      min-height: 40px;
      padding-block: 4px;
      padding-inline: 12px 8px;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      color: var(--color-base-content);
      font: inherit;
      font-size: 0.875rem;
      text-align: start;
      cursor: pointer;
    }
    .ms-trigger.sm {
      min-height: 32px;
    }
    .ms-value {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ms-chevron {
      display: inline-flex;
      flex: none;
      margin-inline-start: auto;
      color: var(--color-text-secondary);
    }

    /* The field. Its width never depends on what is selected; the fallback is for shrink-to-fit parents. */
    .ms-root {
      position: relative;
      contain: inline-size;
      contain-intrinsic-inline-size: 20rem;
    }
    .ms-field {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
      min-height: 40px;
      padding-block: 3px;
      padding-inline: 12px 8px;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      color: var(--color-base-content);
      font-size: 0.875rem;
      cursor: text;
    }
    .ms-field.sm {
      min-height: 32px;
    }
    .ms-field:has(.ms-input:focus-visible) {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .ms-search-icon {
      display: inline-flex;
      flex: none;
      color: var(--color-text-tertiary);
    }
    .ms-badges {
      display: flex;
      flex: 0 1 auto;
      align-items: center;
      gap: 8px;
      min-width: 0;
      cursor: default;
    }
    /* The padding keeps the focus rings inside the scroll box; the margin takes its space back. */
    .ms-badges.expanded {
      flex-wrap: wrap;
      max-height: 10rem;
      margin: -2px -4px;
      padding: 4px;
      overflow-y: auto;
    }
    .ms-badge {
      display: inline-flex;
      flex: 0 1 auto;
      align-items: center;
      gap: 2px;
      min-width: 0;
      max-width: 8.5rem;
      height: 26px;
      padding-inline-start: 10px;
      border: 1px solid transparent;
      border-radius: 13px;
      background: color-mix(in oklab, var(--color-base-content) 8%, var(--color-base-100));
      color: var(--color-base-content);
      font-size: 0.8125rem;
      white-space: nowrap;
    }
    .ms-badges.expanded .ms-badge {
      max-width: 100%;
    }
    .ms-badge.summary {
      flex: none;
    }
    .ms-badge-label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ms-remove,
    .ms-toggle {
      appearance: none;
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
    .ms-toggle {
      border-radius: 6px;
      color: var(--color-text-secondary);
      margin-inline-start: auto;
    }
    .ms-more {
      appearance: none;
      flex: none;
      height: 26px;
      padding: 0 10px;
      border: 1px solid var(--color-border-default);
      border-radius: 13px;
      background: var(--color-base-100);
      color: var(--color-base-content);
      font: inherit;
      font-size: 0.8125rem;
      cursor: pointer;
    }
    .sm .ms-badge,
    .sm .ms-more {
      height: 24px;
    }
    .ms-input {
      flex: 1 1 0;
      width: 0;
      min-width: 2rem;
      height: 24px;
      padding: 0;
      border: 0;
      outline: none;
      background: transparent;
      color: var(--color-base-content);
      font: inherit;
      text-overflow: ellipsis;
    }
    /* The field draws the input's ring. */
    .ms-input:focus-visible {
      outline-style: solid;
      outline-color: transparent;
    }
    .ms-popup {
      position: absolute;
      inset-inline: 0;
      top: 100%;
      z-index: 30;
      margin-top: 4px;
      padding: 4px;
      border: 1px solid var(--color-border-subtle);
      border-radius: 8px;
      background: var(--color-base-100);
      box-shadow: 0 8px 24px color-mix(in oklab, black 20%, transparent);
      font-size: 0.8125rem;
      color: var(--color-base-content);
    }
    .ms-popup[hidden] {
      display: none;
    }
    .ms-listbox {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 2px;
      max-height: 280px;
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }
    .ms-row {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 34px;
      padding: 0 10px;
      border-radius: 6px;
      cursor: pointer;
    }
    .ms-row.is-picked {
      background: color-mix(in oklab, var(--color-primary) 7%, var(--color-base-100));
    }
    .ms-row.is-active {
      background: color-mix(in oklab, var(--color-primary) 18%, var(--color-base-100));
    }
    .ms-row-label {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ms-row-count {
      flex: none;
      color: var(--color-text-secondary);
    }
    .ms-row-check {
      display: inline-flex;
      flex: none;
      width: 16px;
      color: var(--color-primary);
    }
    .ms-none {
      margin: 0;
      padding: 8px 10px;
      color: var(--color-text-secondary);
    }
    .ms-sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    /* The sheet. */
    .ms-panel {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
      min-width: 0;
      font-size: 0.8125rem;
      color: var(--color-base-content);
    }
    .ms-search {
      box-sizing: border-box;
      width: 100%;
      min-height: 44px;
      padding: 0 10px;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      color: var(--color-base-content);
      font: inherit;
    }
    .ms-list {
      margin: 0;
      padding: 0;
      list-style: none;
      max-height: 240px;
      overflow-y: auto;
    }
    .ms-option {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 0 8px;
      border-radius: 6px;
      cursor: pointer;
    }
    .ms-option:hover {
      background: var(--color-base-200);
    }
    .ms-option-label {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ms-count {
      flex: none;
      color: var(--color-text-tertiary);
    }
    .ms-check {
      flex: none;
      width: 16px;
      height: 16px;
      margin: 0;
      accent-color: var(--color-primary);
    }
    .ms-empty {
      margin: 0;
      padding: 8px;
      color: var(--color-text-secondary);
    }
    .ms-actions {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
    }
    .ms-btn {
      min-height: 44px;
      padding: 0 12px;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      color: var(--color-base-content);
      font: inherit;
      cursor: pointer;
    }
    .ms-btn-primary {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: var(--color-primary-content);
    }
    .ms-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* Touch target: 44px tall below the 40rem viewport breakpoint (the device, never the container). */
    @media (max-width: 39.99rem) {
      .ms-trigger {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .ms-trigger,
      .ms-field {
        border-color: ButtonText;
      }
      .ms-badge,
      .ms-remove,
      .ms-toggle,
      .ms-more {
        border-color: ButtonBorder;
      }
      /* Picked rows carry the selection colours, the active row an outline, so the two differ. */
      .ms-row {
        forced-color-adjust: none;
        background: Canvas;
        color: CanvasText;
      }
      .ms-row .ms-row-count,
      .ms-row .ms-row-check {
        color: inherit;
      }
      .ms-row.is-picked {
        background: SelectedItem;
        color: SelectedItemText;
      }
      .ms-row.is-active {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
      .ms-row.is-picked.is-active {
        outline: 2px dashed SelectedItemText;
      }
      .ms-btn-primary {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
    }
  `;

  willUpdate(changed) {
    // With nothing left to reveal, the badges are no longer expanded.
    if (changed.has('value') && this._selected().length <= MAX_BADGES) this._expanded = false;
  }

  updated(changed) {
    super.updated(changed);
    if (!this._reveal) return;
    this._reveal = false;
    const list = this.renderRoot.querySelector('.ms-listbox');
    scrollRowIntoList(list, list?.querySelector('.is-active'));
  }

  _options() {
    return Array.isArray(this.options) ? this.options : [];
  }

  _selected() {
    return Array.isArray(this.value) ? this.value : [];
  }

  _labelOf(optionValue) {
    return this._options().find((option) => option.value === optionValue)?.label ?? optionValue;
  }

  _visibleOptions() {
    const query = this._query.trim().toLocaleLowerCase();
    if (!query) return this._options();
    return this._options().filter((option) => String(option.label).toLocaleLowerCase().includes(query));
  }

  _input() {
    return this.renderRoot.querySelector('.ms-input');
  }

  // --- Wide layout: the field ---------------------------------------------------------------

  _commit(next, announcement) {
    this.value = next;
    this._announcement = {text: announcement};
    emit(this, 'dbp-multi-select:change', {value: next});
  }

  // New picks go last, so the badges follow the order of picking.
  _togglePick(optionValue) {
    const selected = this._selected();
    const picked = selected.includes(optionValue);
    const next = picked ? selected.filter((v) => v !== optionValue) : [...selected, optionValue];
    const params = [this._labelOf(optionValue), formatValue(next.length, 'integer')];
    this._commit(
      next,
      picked ? i18n.getMessage('{0} removed, {1} selected', params) : i18n.getMessage('{0} added, {1} selected', params)
    );
  }

  async _remove(event, optionValue, index) {
    // A mouse press does not take focus (see render), so only a keyboard user has it on the button.
    const hadFocus = Boolean(this.renderRoot.activeElement?.closest('.ms-badges'));
    const onButton = this.renderRoot.activeElement === event.currentTarget;
    this._togglePick(optionValue);
    if (!hadFocus) return;
    await this.updateComplete;
    // Focus stays on a control that survived the removal, unless it was the removed badge's button.
    if (!onButton && this.renderRoot.activeElement) return;
    const buttons = this.renderRoot.querySelectorAll('.ms-badges .ms-remove');
    if (buttons.length) buttons[Math.min(index, buttons.length - 1)].focus();
    else this._input()?.focus();
  }

  _clearSelection() {
    // The button goes away with the selection, so focus moves first; leaving the field would close the list.
    this._input()?.focus();
    this._commit([], i18n.getMessage('Selection cleared, {0} selected', [formatValue(0, 'integer')]));
  }

  async _expand() {
    this._expanded = true;
    await this.updateComplete;
    this.renderRoot.querySelectorAll('.ms-badges .ms-remove')[MAX_BADGES]?.focus();
  }

  async _fold() {
    this._expanded = false;
    await this.updateComplete;
    this.renderRoot.querySelector('.ms-more')?.focus();
  }

  _show(active = null) {
    this._open = true;
    this._expanded = false;
    this._active = active;
    this._reveal = active !== null;
  }

  _hide() {
    this._open = false;
    this._query = '';
    this._active = null;
  }

  // A press on the field outside its buttons puts focus in the input and opens the list.
  _onFieldDown(event) {
    if (event.button !== 0 || event.target.closest('button')) return;
    // Scrolling the expanded badges must not fold them.
    if (this._expanded && this._onScrollBar(event)) return;
    const input = this._input();
    if (event.target !== input) {
      event.preventDefault();
      input.focus();
    }
    if (!this._open) this._show();
  }

  // The press is on the vertical scroll bar of the badges, which sits at the end of their box. A box that
  // does not scroll has no bar, so every press on it is a gap.
  _onScrollBar(event) {
    const box = event.target;
    if (!box.classList.contains('ms-badges') || box.scrollHeight <= box.clientHeight) return false;
    const bar = box.offsetWidth - box.clientWidth || OVERLAY_SCROLL_BAR_PX;
    const x = event.clientX - box.getBoundingClientRect().left;
    return getComputedStyle(box).direction === 'rtl' ? x < bar : x >= box.offsetWidth - bar;
  }

  _onToggleButton() {
    this._input().focus();
    if (this._open) this._hide();
    else this._show();
  }

  _onFocusOut(event) {
    if (!this._open) return;
    if (event.relatedTarget && event.currentTarget.contains(event.relatedTarget)) return;
    this._hide();
  }

  // Tabbing into the input opens the list: the key is released on the input it moved focus to,
  // which focus moved from code never does.
  _onInputKeyup(event) {
    if (event.key === 'Tab' && !this._open) this._show();
  }

  _onInput(event) {
    if (!this._open) this._show();
    this._query = event.target.value;
    this._active = null;
  }

  _onInputKeydown(event) {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this._move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter' && event.repeat) {
      // One press acts once. This also covers a press that began on "Clear selection".
      event.preventDefault();
    } else if (event.key === 'Enter' && this._open) {
      event.preventDefault();
      if (this._visibleOptions().some((option) => option.value === this._active)) this._togglePick(this._active);
    }
  }

  // Moves the active row by one, wrapping around; opens the list first when it is closed.
  _move(step) {
    const values = this._visibleOptions().map((option) => option.value);
    const at = values.indexOf(this._active);
    const next = at < 0 ? (step > 0 ? 0 : values.length - 1) : (at + step + values.length) % values.length;
    const active = values[next] ?? null;
    if (!this._open) this._show(active);
    else {
      this._active = active;
      this._reveal = true;
    }
  }

  // Escape closes the list; with the list closed, Escape inside expanded badges folds them.
  _onEscape(event) {
    // Escape that cancels an IME composition belongs to the input method.
    if (event.key !== 'Escape' || event.isComposing) return;
    if (this._open) {
      this._input().focus();
      this._hide();
    } else if (this._expanded && event.target.closest('.ms-badges')) {
      this._fold();
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  /* eslint-disable @servicenow/aiux-a11y/interactive-element-needs-role -- the badges' keydown only stops key repeat */
  _renderBadges(selected) {
    const shown = this._expanded ? selected : selected.slice(0, MAX_BADGES);
    const more = selected.length - MAX_BADGES;
    // Holding Enter must not go on to press the button that takes focus next.
    const noRepeat = (event) => {
      if (event.key === 'Enter' && event.repeat) event.preventDefault();
    };
    return html`<span class=${classMap({'ms-badges': true, expanded: this._expanded})} @keydown=${noRepeat}>
      ${repeat(
        shown,
        (optionValue) => optionValue,
        (optionValue, index) => {
          const label = this._labelOf(optionValue);
          return html`<span class="ms-badge">
            <span class="ms-badge-label" title=${label}>${label}</span>
            <button
              type="button"
              class="ms-remove"
              aria-label=${i18n.getMessage('Remove {0}', [label])}
              @mousedown=${(event) => event.preventDefault()}
              @click=${(event) => this._remove(event, optionValue, index)}
            >
              ${icon({name: 'close', size: 'xs'})}
            </button>
          </span>`;
        }
      )}
      ${more > 0 && !this._expanded
        ? html`<button
            type="button"
            class="ms-more"
            aria-expanded="false"
            aria-label=${i18n.getMessage('+{0}, show all selected', [formatValue(more, 'integer')])}
            @mousedown=${(event) => event.preventDefault()}
            @click=${this._expand}
          >
            ${i18n.getMessage('+{0}', [formatValue(more, 'integer')])}
          </button>`
        : nothing}
      ${more > 0 && this._expanded
        ? html`<button
            type="button"
            class="ms-more"
            aria-expanded="true"
            @mousedown=${(event) => event.preventDefault()}
            @click=${this._fold}
          >
            ${i18n.getMessage('Show less')}
          </button>`
        : nothing}
    </span>`;
  }

  /* eslint-enable @servicenow/aiux-a11y/interactive-element-needs-role */

  _renderSummary(count) {
    return html`<span class="ms-badge summary">
      ${i18n.getMessage('{0} selected', [formatValue(count, 'integer')])}
      <button
        type="button"
        class="ms-remove"
        aria-label=${i18n.getMessage('Clear selection')}
        @mousedown=${(event) => event.preventDefault()}
        @click=${this._clearSelection}
      >
        ${icon({name: 'close', size: 'xs'})}
      </button>
    </span>`;
  }

  /* eslint-disable @servicenow/aiux-a11y/interactive-supports-focus, @servicenow/aiux-a11y/no-noninteractive-to-interactive-role, @servicenow/aiux-a11y/click-events-have-key-events, @servicenow/aiux-a11y/prefer-semantic-elements, @servicenow/aiux-a11y/option-requires-listbox-parent, @servicenow/aiux-a11y/interactive-element-needs-role -- APG combobox: focus stays on the input via aria-activedescendant; the listbox and options are not focusable, and the field's handlers only forward presses and keys to its controls */
  _renderField() {
    const inputId = `${this._uid}-input`;
    const labelId = `${this._uid}-label`;
    const listId = `${this._uid}-list`;
    const descId = `${this._uid}-desc`;
    const selected = this._selected();
    const picked = new Set(selected);
    const options = this._visibleOptions();
    const active = this._open ? options.findIndex((option) => option.value === this._active) : -1;
    const badges = !this._open && selected.length > 0;
    const listed = this._open && options.length > 0;
    const description = selected.length
      ? i18n.getMessage('Selected: {0}', [
          new Intl.ListFormat(resolveLocale(), {type: 'conjunction'}).format(selected.map((v) => String(this._labelOf(v))))
        ])
      : '';
    return html`
      <label id=${labelId} class="ms-label" for=${inputId}>${this.label}</label>
      <div class="ms-root" @focusout=${this._onFocusOut} @keydown=${this._onEscape}>
        <div
          class=${classMap({'ms-field': true, sm: this.size === 'sm', open: this._open})}
          @mousedown=${this._onFieldDown}
        >
          ${badges ? nothing : html`<span class="ms-search-icon">${icon({name: 'magnifying-glass', size: 'sm'})}</span>`}
          ${badges ? this._renderBadges(selected) : nothing}
          ${this._open && selected.length ? this._renderSummary(selected.length) : nothing}
          <input
            id=${inputId}
            class="ms-input"
            type="text"
            role="combobox"
            autocomplete="off"
            aria-autocomplete="list"
            aria-expanded=${listed ? 'true' : 'false'}
            aria-controls=${listId}
            aria-activedescendant=${active >= 0 ? `${this._uid}-opt-${active}` : nothing}
            aria-describedby=${description ? descId : nothing}
            placeholder=${selected.length ? nothing : this.allLabel || i18n.getMessage('All')}
            .value=${this._query}
            @input=${this._onInput}
            @keydown=${this._onInputKeydown}
            @keyup=${this._onInputKeyup}
          />
          <button
            type="button"
            class="ms-toggle"
            tabindex="-1"
            aria-label=${i18n.getMessage('Show options')}
            aria-expanded=${this._open ? 'true' : 'false'}
            aria-controls=${listId}
            @mousedown=${(event) => event.preventDefault()}
            @click=${this._onToggleButton}
          >
            ${icon({name: 'chevron-down', size: 'sm'})}
          </button>
        </div>
        <div class="ms-popup" ?hidden=${!this._open} @mousedown=${(event) => event.preventDefault()}>
          <ul id=${listId} class="ms-listbox" role="listbox" aria-multiselectable="true" aria-labelledby=${labelId}>
            ${options.map((option, index) => {
              const on = picked.has(option.value);
              return html`<li
                id=${`${this._uid}-opt-${index}`}
                role="option"
                aria-selected=${on ? 'true' : 'false'}
                class=${classMap({'ms-row': true, 'is-picked': on, 'is-active': index === active})}
                @mousemove=${() => (this._active = option.value)}
                @click=${() => {
                  this._input().focus();
                  this._togglePick(option.value);
                }}
              >
                <span class="ms-row-label" title=${option.label}>${option.label}</span>
                ${option.count === undefined || option.count === null
                  ? nothing
                  : html`<span class="ms-row-count">${formatValue(option.count, 'integer')}</span>`}
                <span class="ms-row-check">${on ? icon({name: 'check', size: 'sm'}) : nothing}</span>
              </li>`;
            })}
          </ul>
          ${this._open && options.length === 0 ? html`<p class="ms-none" role="status">${i18n.getMessage('No matches')}</p>` : nothing}
        </div>
        <span id=${descId} hidden>${description}</span>
        <span class="ms-sr" aria-live="polite">${keyed(this._announcement, html`<span>${this._announcement.text}</span>`)}</span>
      </div>
    `;
  }
  /* eslint-enable @servicenow/aiux-a11y/interactive-supports-focus, @servicenow/aiux-a11y/no-noninteractive-to-interactive-role, @servicenow/aiux-a11y/click-events-have-key-events, @servicenow/aiux-a11y/prefer-semantic-elements, @servicenow/aiux-a11y/option-requires-listbox-parent, @servicenow/aiux-a11y/interactive-element-needs-role */

  // --- Narrow layout: the button and the sheet ----------------------------------------------

  _openSheet() {
    this._draft = [...this._selected()];
    this._query = '';
    this._sheetOpen = true;
  }

  _closeSheet() {
    this._sheetOpen = false;
    this._query = '';
  }

  _onTriggerKey(event) {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    this._openSheet();
  }

  _toggleDraft(optionValue, checked) {
    const next = new Set(this._draft);
    if (checked) next.add(optionValue);
    else next.delete(optionValue);
    // Keep the options' order, and drop any value that is no longer an option.
    this._draft = this._options().map((option) => option.value).filter((v) => next.has(v));
  }

  _done() {
    this.value = [...this._draft];
    emit(this, 'dbp-multi-select:change', {value: this.value});
    this._sheetOpen = false;
  }

  _summary() {
    const selected = this._selected();
    if (selected.length === 0) return this.allLabel || i18n.getMessage('All');
    if (selected.length === 1) return this._labelOf(selected[0]);
    return i18n.getMessage('{0} selected', [formatValue(selected.length, 'integer')]);
  }

  _renderSheet() {
    const summary = this._summary();
    const labelId = `${this._uid}-label`;
    const valueId = `${this._uid}-value`;
    const options = this._visibleOptions();
    const draft = new Set(this._draft);
    return html`
      <span id=${labelId} class="ms-label">${this.label}</span>
      <button
        type="button"
        class="ms-trigger ${this.size === 'sm' ? 'sm aiux-select aiux-select-sm' : 'aiux-select aiux-select-md'}"
        aria-labelledby="${labelId} ${valueId}"
        aria-haspopup="dialog"
        aria-expanded=${String(this._sheetOpen)}
        @click=${this._openSheet}
        @keydown=${this._onTriggerKey}
      >
        <span id=${valueId} class="ms-value" title=${summary}>${summary}</span>
        <span class="ms-chevron">${icon({name: 'chevron-down', size: 'sm'})}</span>
      </button>
      <x-2350307-dashboar-dashboard-boilerplate-overlay-panel
        placement="bottom"
        heading=${this.label}
        .open=${this._sheetOpen}
        @dbp-overlay-panel:close=${this._closeSheet}
      >
        <div class="ms-panel">
          <input
            class="ms-search"
            type="search"
            aria-label=${i18n.getMessage('Search {0}', [this.label])}
            placeholder=${i18n.getMessage('Search')}
            .value=${this._query}
            ?autofocus=${true}
            @input=${(event) => (this._query = event.target.value)}
          />
          <ul class="ms-list" aria-label=${this.label || nothing}>
            ${options.map(
              (option) => html`<li>
                <label class="ms-option">
                  <input
                    type="checkbox"
                    class="ms-check"
                    .checked=${draft.has(option.value)}
                    @change=${(event) => this._toggleDraft(option.value, event.target.checked)}
                  />
                  <span class="ms-option-label" title=${option.label}>${option.label}</span>
                  ${option.count === undefined || option.count === null
                    ? nothing
                    : html`<span class="ms-count">${formatValue(option.count, 'integer')}</span>`}
                </label>
              </li>`
            )}
          </ul>
          ${options.length === 0 ? html`<p class="ms-empty" role="status">${i18n.getMessage('No matches')}</p>` : nothing}
        </div>
        <div slot="footer" class="ms-actions">
          <button type="button" class="ms-btn" ?disabled=${this._draft.length === 0} @click=${() => (this._draft = [])}>${i18n.getMessage('Clear all')}</button>
          <button type="button" class="ms-btn ms-btn-primary" @click=${this._done}>${i18n.getMessage('Done · {0} selected', [formatValue(this._draft.length, 'integer')])}</button>
        </div>
      </x-2350307-dashboar-dashboard-boilerplate-overlay-panel>
    `;
  }

  render() {
    return this._narrow ? this._renderSheet() : this._renderField();
  }
}
