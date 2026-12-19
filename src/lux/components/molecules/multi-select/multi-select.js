import {html, css, isServer, nothing} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-sn-popover';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../overlay-panel/overlay-panel.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Below 40rem of viewport the picker opens as a bottom sheet instead of a popover.
const SHEET_QUERY = '(max-width: 39.99rem)';

/**
 * Multi-select filter: a trigger that shows the selection and a checkbox list in a
 * popover (a bottom sheet below 40rem). Changes are a draft until Done; Escape or
 * an outside click discards the draft and focus returns to the trigger.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-multi-select')
export default class MultiSelect extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible label; names the trigger and the sheet')})
  label = '';

  @property({type: Array, description: i18n.getMessage('Options as {value, label, count?} objects')})
  options = [];

  @property({type: Array, description: i18n.getMessage('Selected option values')})
  value = [];

  @property({type: String, attribute: 'all-label', description: i18n.getMessage('Trigger text when nothing is selected; empty means All')})
  allLabel = '';

  @property({
    type: Boolean,
    description: i18n.getMessage('Shows a search field above the list; set searchable="false" to hide it'),
    converter: {fromAttribute: (raw) => raw !== 'false'}
  })
  searchable = true;

  @property({type: String, description: i18n.getMessage('Trigger size: sm or md')})
  size = 'md';

  @state() _narrow = false;

  _mql = null;

  _onMql = () => {
    this._narrow = Boolean(this._mql?.matches);
  };

  @state() _sheetOpen = false;

  @state() _query = '';

  // Selection being edited; it replaces `value` only on Done.
  @state() _draft = [];

  @query('aiux-sn-popover')
  _popover;

  _uid = `ms-${Math.random().toString(36).slice(2, 8)}`;

  connectedCallback() {
    super.connectedCallback();
    if (isServer || this._mql) return;
    // Read the viewport before the first render, so a play function or a first click never sees the wrong layout.
    this._mql = window.matchMedia(SHEET_QUERY);
    this._mql.addEventListener('change', this._onMql);
    this._narrow = this._mql.matches;
  }

  disconnectedCallback() {
    this._mql?.removeEventListener('change', this._onMql);
    this._mql = null;
    super.disconnectedCallback();
  }

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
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
    /* The popover wrapper fills the host, so the trigger keeps its width when the selection changes. */
    aiux-sn-popover {
      display: block;
      width: 100%;
    }
    .ms-label {
      display: block;
      margin-bottom: 4px;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-base-content);
      overflow-wrap: anywhere;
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
    /* Touch target: 44px tall below the 40rem viewport breakpoint (the device, never the container). */
    @media (max-width: 39.99rem) {
      .ms-trigger {
        min-height: 44px;
      }
    }
    /* Sheet buttons sit in the overlay's footer, outside the viewport media query. */
    .ms-footer-touch {
      min-height: 44px;
    }
    @media (forced-colors: active) {
      .ms-trigger {
        border-color: ButtonText;
      }
    }
  `;

  // Opening the popover starts a draft from the committed value.
  _onOpened() {
    this._draft = [...this.value];
    this._query = '';
  }

  _onClosed() {
    this._draft = [...this.value];
    this._query = '';
  }

  _openSheet() {
    this._draft = [...this.value];
    this._query = '';
    this._sheetOpen = true;
  }

  _closeSheet() {
    this._sheetOpen = false;
    this._query = '';
  }

  // The popover handles clicks on the trigger in the wide layout; this is the sheet's opener.
  _onTriggerClick() {
    if (this._narrow) this._openSheet();
  }

  _onTriggerKey(event) {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (this._narrow) this._openSheet();
    else this._popover?.show();
  }

  _toggle(optionValue, checked) {
    const next = new Set(this._draft);
    if (checked) next.add(optionValue);
    else next.delete(optionValue);
    // Keep the options' order, and drop any value that is no longer an option.
    this._draft = this.options.map((option) => option.value).filter((v) => next.has(v));
  }

  _clear() {
    this._draft = [];
  }

  _done() {
    this.value = [...this._draft];
    emit(this, 'dbp-multi-select:change', {value: this.value});
    if (this._narrow) this._sheetOpen = false;
    else this._popover?.hide();
  }

  _onSearch(event) {
    this._query = event.target.value;
  }

  _labelOf(optionValue) {
    return this.options.find((option) => option.value === optionValue)?.label ?? optionValue;
  }

  _summary() {
    const selected = Array.isArray(this.value) ? this.value : [];
    if (selected.length === 0) return this.allLabel || i18n.getMessage('All');
    if (selected.length === 1) return this._labelOf(selected[0]);
    return i18n.getMessage('{0} selected', [formatValue(selected.length, 'integer')]);
  }

  _visibleOptions() {
    const options = Array.isArray(this.options) ? this.options : [];
    const query = this._query.trim().toLocaleLowerCase();
    if (!query) return options;
    return options.filter((option) => String(option.label).toLocaleLowerCase().includes(query));
  }

  // In the sheet, Done names the draft count so the user sees what Done will apply.
  _actionButtons(sheet = false) {
    const touch = this._narrow ? 'ms-footer-touch' : '';
    const done = sheet
      ? i18n.getMessage('Done · {0} selected', [formatValue(this._draft.length, 'integer')])
      : i18n.getMessage('Done');
    return html`
      <button type="button" class="ms-btn ${touch}" ?disabled=${this._draft.length === 0} @click=${this._clear}>${i18n.getMessage('Clear all')}</button>
      <button type="button" class="ms-btn ms-btn-primary ${touch}" @click=${this._done}>${done}</button>
    `;
  }

  // The panel body is shared by the popover and the sheet. The popover moves its content
  // out of this shadow root, so the body carries its own <style>.
  _panelBody() {
    const options = this._visibleOptions();
    const selected = new Set(this._draft);
    const panelClass = classMap({'ms-panel': true, 'ms-touch': this._narrow, 'ms-sheet': this._narrow});
    return html`
      <style>
        .ms-panel.ms-sheet { width: 100%; }
        .ms-actions.ms-sheet-actions { width: 100%; padding-top: 0; border-top: 0; }
        .ms-panel { display: flex; flex-direction: column; gap: 8px; width: min(280px, calc(100vw - 48px)); min-width: 0; font-size: 0.8125rem; color: var(--color-base-content); }
        .ms-search { box-sizing: border-box; width: 100%; min-height: 32px; padding: 0 10px; border: 1px solid var(--color-border-default); border-radius: 8px; background: var(--color-base-100); color: var(--color-base-content); font: inherit; }
        .ms-list { margin: 0; padding: 0; list-style: none; max-height: 240px; overflow-y: auto; }
        .ms-option { display: flex; align-items: center; gap: 10px; min-height: 32px; padding: 0 8px; border-radius: 6px; cursor: pointer; }
        .ms-option:hover { background: var(--color-base-200); }
        .ms-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ms-count { flex: none; color: var(--color-text-tertiary); }
        .ms-check { flex: none; width: 16px; height: 16px; margin: 0; accent-color: var(--color-primary); }
        .ms-empty { margin: 0; padding: 8px; color: var(--color-text-secondary); }
        .ms-actions { display: flex; justify-content: space-between; gap: 8px; padding-top: 8px; border-top: 1px solid var(--color-border-subtle); }
        .ms-btn { min-height: 32px; padding: 0 12px; border: 1px solid var(--color-border-default); border-radius: 8px; background: var(--color-base-100); color: var(--color-base-content); font: inherit; cursor: pointer; }
        .ms-btn-primary { background: var(--color-primary); border-color: var(--color-primary); color: var(--color-primary-content); }
        .ms-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .ms-touch .ms-option, .ms-touch .ms-search { min-height: 44px; }
        .ms-panel :focus-visible { outline-style: solid; outline-width: 2px; outline-offset: 2px; outline-color: var(--color-primary); }
        @media (forced-colors: active) {
          .ms-btn-primary { forced-color-adjust: none; background: SelectedItem; color: SelectedItemText; border-color: SelectedItem; }
        }
      </style>
      <div class=${panelClass}>
        ${this.searchable
          ? html`<input
              class="ms-search"
              type="search"
              aria-label=${i18n.getMessage('Search {0}', [this.label])}
              placeholder=${i18n.getMessage('Search')}
              .value=${this._query}
              ?autofocus=${true}
              @input=${this._onSearch}
            />`
          : nothing}
        <ul class="ms-list" aria-label=${this.label || nothing}>
          ${options.map(
            (option, index) => html`<li>
              <label class="ms-option">
                <input
                  type="checkbox"
                  class="ms-check"
                  .checked=${selected.has(option.value)}
                  ?autofocus=${!this.searchable && index === 0}
                  @change=${(event) => this._toggle(option.value, event.target.checked)}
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
        ${this._narrow ? nothing : html`<div class="ms-actions">${this._actionButtons()}</div>`}
      </div>
    `;
  }

  render() {
    const summary = this._summary();
    const labelId = `${this._uid}-label`;
    const valueId = `${this._uid}-value`;
    const sizeClass = this.size === 'sm' ? 'sm' : '';
    const trigger = html`<button
      type="button"
      class="ms-trigger ${sizeClass} aiux-select ${this.size === 'sm' ? 'aiux-select-sm' : 'aiux-select-md'}"
      slot=${this._narrow ? nothing : 'trigger'}
      aria-labelledby="${labelId} ${valueId}"
      aria-haspopup=${this._narrow ? 'dialog' : nothing}
      aria-expanded=${this._narrow ? String(this._sheetOpen) : nothing}
      @click=${this._onTriggerClick}
      @keydown=${this._onTriggerKey}
    >
      <span id=${valueId} class="ms-value" title=${summary}>${summary}</span>
      <span class="ms-chevron">${icon({name: 'chevron-down', size: 'sm'})}</span>
    </button>`;

    return html`
      <span id=${labelId} class="ms-label">${this.label}</span>
      ${this._narrow
        ? html`${trigger}
            <x-2350307-dashboar-dashboard-boilerplate-overlay-panel
              placement="bottom"
              heading=${this.label}
              .open=${this._sheetOpen}
              @dbp-overlay-panel:close=${this._closeSheet}
            >
              ${this._panelBody()}
              <div slot="footer" class="ms-actions ms-sheet-actions">${this._actionButtons(true)}</div>
            </x-2350307-dashboar-dashboard-boilerplate-overlay-panel>`
        : html`<aiux-sn-popover
            placement="bottom-start"
            interaction-type="dialog"
            .configAria=${{panel: {role: 'dialog', 'aria-label': this.label || summary}}}
            @aiux-sn-popover:opened=${this._onOpened}
            @aiux-sn-popover:closed=${this._onClosed}
          >
            ${trigger}
            <div slot="content">${this._panelBody()}</div>
          </aiux-sn-popover>`}
    `;
  }
}
