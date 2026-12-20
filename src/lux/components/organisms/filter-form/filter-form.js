import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../molecules/text-field/text-field.js';
import '../../molecules/select-field/select-field.js';
import '../../molecules/search-field/search-field.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for each button. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Draft-and-apply filter form (pattern B). Typing or choosing changes a draft
 * only; nothing applies until Apply, or Enter in a text field. A status line
 * counts the changes not applied. Below 40rem the always-visible search applies
 * on a debounce (pattern J), and the other fields live in a bottom sheet with a
 * live result count: they are drafts until Show results.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-filter-form')
export default class FilterForm extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Fields as {id, label, type: text|select, placeholder?, options?} objects')})
  fields = [];

  @property({type: Object, description: i18n.getMessage('Applied values keyed by field id')})
  applied = {};

  @property({type: Object, description: i18n.getMessage('Draft values keyed by field id; null means the draft equals applied')})
  draft = null;

  @property({type: Number, attribute: 'result-count', description: i18n.getMessage('Result count shown on the Show results button; null shows "Show results"')})
  resultCount = null;

  @property({type: String, attribute: 'search-field', description: i18n.getMessage('Field id used as the search box on small screens')})
  searchField = '';

  @property({type: Boolean, attribute: 'open-sheet', description: i18n.getMessage('Opens the bottom sheet on small screens')})
  openSheet = false;

  @state() _draft = {};

  @state() _sheetOpen = false;

  @state() _sheetDraft = {};

  // The applied, draft and fields values the current draft was reset from (not rendered, so not a state).
  _inputKey = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    .fl-btn:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    @media (forced-colors: active) {
      .fl-btn {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  // The draft resets only when applied, draft or fields change by value. A page rebuilds these objects on every
  // render, so an identity check would wipe a draft the user is typing; equal values keep it.
  willUpdate(changed) {
    if (changed.has('applied') || changed.has('draft') || changed.has('fields')) {
      const key = JSON.stringify([this.applied ?? null, this.draft ?? null, this.fields ?? null]);
      if (key !== this._inputKey) {
        this._inputKey = key;
        this._draft = {...this._base()};
      }
    }
    if (changed.has('openSheet') && this.openSheet && !this._sheetOpen) {
      this._openSheet();
    }
  }

  _fields() {
    return Array.isArray(this.fields) ? this.fields : [];
  }

  _base() {
    return this.draft ?? this.applied ?? {};
  }

  _text(value) {
    return value === null || value === undefined ? '' : String(value);
  }

  // Field values for an event payload: every field id, with empty strings for unset fields.
  _values(source) {
    const values = {};
    for (const field of this._fields()) values[field.id] = this._text(source?.[field.id]);
    return values;
  }

  _changes() {
    const applied = this.applied ?? {};
    return this._fields().filter((field) => this._text(this._draft[field.id]) !== this._text(applied[field.id])).length;
  }

  _appliedCount() {
    const applied = this.applied ?? {};
    return this._fields().filter((field) => this._text(applied[field.id]) !== '').length;
  }

  _setDraft(id, value) {
    this._draft = {...this._draft, [id]: value};
    emit(this, 'dbp-filter-form:draft-change', {values: this._values(this._draft)});
  }

  _setSheetDraft(id, value) {
    this._sheetDraft = {...this._sheetDraft, [id]: value};
    emit(this, 'dbp-filter-form:draft-change', {values: this._values(this._sheetDraft)});
  }

  _resetDraft() {
    this._draft = {};
    emit(this, 'dbp-filter-form:draft-change', {values: this._values({})});
  }

  // The sheet Reset clears the sheet fields only; the always-visible search keeps its value.
  _resetSheet() {
    const search = this.searchField ? {[this.searchField]: this._sheetDraft[this.searchField]} : {};
    this._sheetDraft = search;
    emit(this, 'dbp-filter-form:draft-change', {values: this._values(search)});
  }

  // source 'apply': the Apply button, Enter in a field. The debounced search box reports 'search' (see _onSearch).
  _onSubmit(event) {
    event.preventDefault();
    emit(this, 'dbp-filter-form:apply', {values: this._values(this._draft), source: 'apply'});
  }

  // Enter in a text field applies. The input lives in the text field's shadow root, so the
  // form's implicit submission does not reach it; the keydown still bubbles out here.
  _onKeydown(event) {
    if (event.key === 'Enter' && !event.isComposing && event.composedPath()[0]?.tagName === 'INPUT') {
      this._onSubmit(event);
    }
  }

  _openSheet() {
    this._sheetDraft = {...this._base()};
    this._sheetOpen = true;
  }

  _closeSheet() {
    // Closing without Show results discards the sheet draft. The page resets its live count to the applied values.
    this._sheetOpen = false;
    this._sheetDraft = {};
    this.openSheet = false;
    emit(this, 'dbp-filter-form:draft-change', {values: this._values(this.applied ?? {})});
    this._focusFiltersButton();
  }

  _showResults() {
    emit(this, 'dbp-filter-form:apply', {values: this._values(this._sheetDraft), source: 'apply'});
    this._sheetOpen = false;
    this._sheetDraft = {};
    this.openSheet = false;
    this._focusFiltersButton();
  }

  // The sheet is modal until it has closed, so focus moves to the Filters button only after both updates have run.
  async _focusFiltersButton() {
    await this.updateComplete;
    await this.renderRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-overlay-panel')?.updateComplete;
    this.renderRoot.querySelector('.filters-button')?.focus();
  }

  // The debounced search box applies on its own: source 'search', so a page can replace its history entry
  // instead of pushing one per typing burst.
  _onSearch(event) {
    const applied = this.applied ?? {};
    emit(this, 'dbp-filter-form:apply', {
      values: this._values({...applied, [this.searchField]: event.detail.value}),
      source: 'search'
    });
  }

  _field(field, values, onChange, cls = '') {
    const value = this._text(values[field.id]);
    if (field.type === 'select') {
      return html`<x-2350307-dashboar-dashboard-boilerplate-select-field
        class=${cls}
        size="sm"
        label=${field.label}
        name=${field.id}
        .options=${field.options ?? []}
        .value=${value}
        @dbp-select-field:change=${(event) => onChange(field.id, event.detail.value)}
      ></x-2350307-dashboar-dashboard-boilerplate-select-field>`;
    }
    return html`<x-2350307-dashboar-dashboard-boilerplate-text-field
      class=${cls}
      size="sm"
      label=${field.label}
      name=${field.id}
      placeholder=${field.placeholder ?? ''}
      .value=${value}
      @dbp-text-field:input=${(event) => onChange(field.id, event.detail.value)}
    ></x-2350307-dashboar-dashboard-boilerplate-text-field>`;
  }

  _countLabel() {
    const count = this.resultCount;
    if (count === null || count === undefined) return i18n.getMessage('Show results');
    return count === 1
      ? i18n.getMessage('Show 1 result')
      : i18n.getMessage('Show {0} results', [formatValue(count, 'integer')]);
  }

  _dirtyLine(changes) {
    return changes === 1
      ? i18n.getMessage('1 change not applied. Nothing reloads until you apply.')
      : i18n.getMessage('{0} changes not applied. Nothing reloads until you apply.', [formatValue(changes, 'integer')]);
  }

  _renderDesktop() {
    const changes = this._changes();
    const fields = this._fields();
    return html`<form
      class="aiux-card hidden @min-[40rem]:flex flex-col gap-3 p-4 min-w-0 max-w-full"
      aria-label=${i18n.getMessage('Filters')}
      @submit=${this._onSubmit}
      @keydown=${this._onKeydown}
    >
      <div class="flex flex-col gap-3 min-w-0 @min-[64rem]:flex-row @min-[64rem]:items-end">
        <div class="grid gap-3 min-w-0 @min-[40rem]:grid-cols-3 @min-[64rem]:grid-flow-col @min-[64rem]:auto-cols-fr @min-[64rem]:flex-1">
          ${fields.map((field) => this._field(field, this._draft, (id, value) => this._setDraft(id, value), 'min-w-0'))}
        </div>
        <div class="flex flex-col gap-2 min-w-0 @min-[64rem]:shrink-0 @min-[64rem]:items-end">
          <p role="status" class=${changes > 0 ? 'flex items-center gap-2 text-xs text-text-primary break-words min-w-0' : 'sr-only'}>
            ${changes > 0
              ? html`<span class="aiux-status aiux-status-warning shrink-0" aria-hidden="true"></span>
                  <span class="min-w-0">${this._dirtyLine(changes)}</span>`
              : nothing}
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="fl-btn aiux-btn aiux-btn-ghost aiux-btn-sm ${FOCUS_RING} max-[39.99rem]:min-h-11" @click=${this._resetDraft}>${i18n.getMessage('Reset')}</button>
            <button type="submit" class="fl-btn aiux-btn aiux-btn-sm aiux-btn-primary ${FOCUS_RING} max-[39.99rem]:min-h-11">${i18n.getMessage('Apply filters')}</button>
          </div>
        </div>
      </div>
    </form>`;
  }

  _renderMobile() {
    const search = this._fields().find((field) => field.id === this.searchField);
    const sheetFields = this._fields().filter((field) => field.id !== this.searchField);
    const count = this._appliedCount();
    return html`<div class="flex @min-[40rem]:hidden flex-col gap-2 min-w-0 max-w-full">
        <div class="flex items-end gap-2 min-w-0">
          ${search
            ? html`<div class="flex-1 min-w-0">
                <x-2350307-dashboar-dashboard-boilerplate-search-field
                  label=${search.label}
                  placeholder=${search.placeholder ?? ''}
                  .value=${this._text((this.applied ?? {})[search.id])}
                  debounce="300"
                  size="md"
                  @dbp-search-field:input=${this._onSearch}
                ></x-2350307-dashboar-dashboard-boilerplate-search-field>
              </div>`
            : nothing}
          <button type="button" class="filters-button fl-btn aiux-btn aiux-btn-sm shrink-0 ${FOCUS_RING} max-[39.99rem]:min-h-11" aria-haspopup="dialog" @click=${this._openSheet}>
            ${icon({name: 'filter', size: 'sm'})}
            ${i18n.getMessage('Filters ({0})', [count])}
          </button>
        </div>
      </div>
      <x-2350307-dashboar-dashboard-boilerplate-overlay-panel
        placement="bottom"
        heading=${i18n.getMessage('Filters')}
        ?open=${this._sheetOpen}
        @dbp-overlay-panel:close=${this._closeSheet}
      >
        <div class="flex flex-col gap-3">
          ${sheetFields.map((field) => this._field(field, this._sheetDraft, (id, value) => this._setSheetDraft(id, value)))}
        </div>
        <div slot="footer" class="flex flex-wrap gap-2 w-full">
          <button type="button" class="fl-btn aiux-btn aiux-btn-ghost flex-1 ${FOCUS_RING} max-[39.99rem]:min-h-11" @click=${this._resetSheet}>${i18n.getMessage('Reset')}</button>
          <button type="button" class="fl-btn aiux-btn aiux-btn-primary flex-[2] ${FOCUS_RING} max-[39.99rem]:min-h-11" @click=${this._showResults}>${this._countLabel()}</button>
        </div>
      </x-2350307-dashboar-dashboard-boilerplate-overlay-panel>`;
  }

  render() {
    return html`<div class="root">${this._renderDesktop()}${this._renderMobile()}</div>`;
  }
}
