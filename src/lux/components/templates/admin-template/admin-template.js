import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '@servicenow/aiux/aiux-components-tabs';
import '@servicenow/aiux/aiux-components-toast';
import '@servicenow/aiux/aiux-components-alert';
import '../../molecules/page-header/page-header.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/pagination/pagination.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import '../../molecules/confirm-dialog/confirm-dialog.js';
import '../../organisms/data-table/data-table.js';
import '../../organisms/entity-form/entity-form.js';
import '../../organisms/condition-builder/condition-builder.js';
import '../../organisms/applied-filters/applied-filters.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for every focusable control in this template (conventions: explicit form).
const FOCUS_RING =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const TABLE_MIN_WIDTH = 860;

// Index of each row action among a row's action buttons (edit first, delete second).
const ROW_ACTION_INDEX = {edit: 0, delete: 1};

// Generic complete labels, used when a tab carries no `labels` from the page. A sentence never gets the entity noun
// inserted, so each label is a whole message (see AdminTabData.labels). Built per call, so they translate in the
// viewer's locale and nothing is resolved at import time (SSR).
const genericLabels = () => ({
  new: i18n.getMessage('New record'),
  edit: i18n.getMessage('Edit record'),
  save: i18n.getMessage('Save record'),
  deleteHeading: i18n.getMessage('Delete this record?')
});

// The tab's labels with the generic fallback for each one the page did not supply.
function labelsOf(tab) {
  const labels = tab?.labels ?? {};
  const generic = genericLabels();
  return {
    new: labels.new || generic.new,
    edit: labels.edit || generic.edit,
    save: labels.save || generic.save,
    deleteHeading: labels.deleteHeading || generic.deleteHeading
  };
}

function operatorLabel(operator) {
  switch (operator) {
    case 'contains':
      return i18n.getMessage('Contains');
    case 'equals':
      return i18n.getMessage('Equals');
    case 'starts_with':
      return i18n.getMessage('Starts with');
    case 'is_empty':
      return i18n.getMessage('Is empty');
    case 'is_not_empty':
      return i18n.getMessage('Is not empty');
    case 'greater_than':
      return i18n.getMessage('Greater than');
    case 'less_than':
      return i18n.getMessage('Less than');
    default:
      return operator;
  }
}

// "Source system Contains Learn", or "Source system Is empty" for operators without a value.
function conditionLabel(condition, fields) {
  const name = fields.find((field) => field.key === condition.field)?.label ?? condition.field;
  if (String(condition.operator).startsWith('is_')) {
    return i18n.getMessage('{0} {1}', [name, operatorLabel(condition.operator)]);
  }
  return i18n.getMessage('{0} {1} {2}', [name, operatorLabel(condition.operator), condition.value]);
}

// Depth-first search through open shadow roots, used to find a row inside the data-table.
function deepQuery(root, selector) {
  if (!root) return null;
  const found = root.querySelector(selector);
  if (found) return found;
  for (const el of root.querySelectorAll('*')) {
    if (el.shadowRoot) {
      const inner = deepQuery(el.shadowRoot, selector);
      if (inner) return inner;
    }
  }
  return null;
}

// The control inside a host (icon-button) or the element itself.
const innerButton = (el) => el?.shadowRoot?.querySelector('button') ?? el ?? null;

/**
 * Administration page: header, tab group of entity tables (widgets, taxonomy, config,
 * exposures), field filters, the editor and the delete confirmation.
 *
 * `data` (Object) is the page's data; the host owns rows, applied filters and the
 * toast, the template owns the open tab, sort, editor, delete target and draft filters.
 *
 * Events: `dbp-admin:tab-change` `{tab}`, `:filters-apply` `{tab, conditions}`, `:save` `{entity, values, mode, saveId, id}`,
 * `:delete` `{entity, id}`, `:refresh` `{tab}` (Refresh and the table's retry), `:page-change` `{tab, page}` (only when the tab has more than one page).
 * Save is host-driven: after `:save` the panel stays open with the form in its saving state until the host
 * reports the result in `data.editor.saveStatus` (see AdminTemplateData). `saveId` is new for each save (`detail.saveId`);
 * the host echoes it back in `saveStatus.saveId`, and a result without the pending `saveId` is ignored.
 *
 * @typedef {Object} AdminTabData
 * @property {string} id Tab id, also the `entity` of the events (`widgets`, `taxonomy`, ...)
 * @property {string} label Tab label
 * @property {string} icon Icon name shown before the label (for example `ai-sparkle`)
 * @property {string} title Section heading
 * @property {string} description Section description
 * @property {string} entity Entity name for the editor form (for example `widget`); no button or heading text is built from it
 * @property {{new: string, edit: string, save: string, deleteHeading: string}} [labels] Complete strings for the tab's
 *   New button, the editor heading in edit mode, the Save button and the delete confirmation heading (for example
 *   'New widget', 'Edit widget', 'Save widget', 'Delete this widget?'). A missing one falls back to a generic complete
 *   string ('New record', 'Edit record', 'Save record', 'Delete this record?'). The editor heading in new mode is `new`.
 * @property {string} tableLabel Accessible name of the table
 * @property {string} nameKey Row key shown in the delete confirmation and the mobile title
 * @property {string[]} [mobileKeys] Row keys shown as lines in the mobile list
 * @property {Array<Object>} columns data-table columns (key, label, type, sortable, ...)
 * @property {Array<Object>} rows Rows with an `id` and one value per column key
 * @property {Array<{key: string, label: string, type: 'text'|'number'|'boolean'}>} filterFields Fields the field filters can use
 * @property {Array<{field: string, operator: string, value: string}>} applied Applied conditions (host state)
 * @property {{page: number, pageCount: number, pageSize: number}} pagination Pagination shown under the table
 * @property {'ready'|'loading'|'error'} [state] Table state; error shows a retry that emits `dbp-admin:refresh`
 * @property {string} [emptyHeading] Heading when the table has no rows
 * @property {string} [emptyBody] Text when the table has no rows
 *
 * @typedef {Object} AdminTemplateData
 * @property {{eyebrow: string, title: string, lead: string}} header Page header
 * @property {AdminTabData[]} tabs Tabs in display order
 * @property {string} [defaultTab] Tab shown first; defaults to the first tab. A new value from the page replaces the
 *   local choice (the tab, and any open editor or delete confirmation closes as on a user tab change, with no event);
 *   the same value re-sent on a reload leaves the user's choice alone.
 * @property {Object<string, {fields: Array<Object>}>} forms Editor fields per tab id, entity-form field shape
 * @property {{tone?: 'success'|'error'|'info'|'warning', message: string} | null} [toast] Result of the last save or delete. The host sets a new object after each result; the toast closes when it is dismissed and comes back only for a new object.
 * @property {{mode: 'edit'|'new', id?: string}} [initialEditor] Opens the editor on the first render (for hosts that restore it from the URL)
 * @property {{id: string}} [initialDelete] Opens the delete confirmation for a row on the first render
 * @property {{saveStatus?: {state: 'idle'|'saving'|'saved'|'error', message?: string, saveId?: string}}} [editor] Save result, read on every data change.
 *   Events: `dbp-admin:save` detail is `{entity, values, mode, saveId, id}`; `id` is the row id the editor was opened for in
 *   `edit` mode (the identity field may change in `values`), and `null` in `new` mode.
 *   Answer each `dbp-admin:save` with a status whose `saveId` is the `detail.saveId` of that event. Results without the
 *   pending `saveId` are ignored, so a rebuilt copy of an older result never counts; send a new object for each result.
 *   The host must always answer a save with `saved`, `error` or `idle`, including on a timeout; until then the editor cannot be dismissed.
 *   `saving` is optional, since the panel already shows the saving state after Save.
 *   `saved` closes the panel and returns focus to the control that opened it.
 *   `error` keeps the panel open with the user's edits, shows `message` inline (a generic message when it is empty) and scrolls it into view.
 *   `idle` clears the pending save and leaves the panel open.
 *   While saving, Escape, the scrim and the close button are ignored and Cancel is `aria-disabled`, so a late result is never lost.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-admin-template')
export default class AdminTemplate extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Admin data: header, tabs, forms and toast; see the typedef in admin-template.js')})
  data = {};

  @state() _tab = '';

  @state() _sort = null;

  // {mode, values} while the editor is open.
  @state() _editor = null;

  // The row awaiting delete confirmation.
  @state() _deleting = null;

  // The toast object the user dismissed; a new toast object shows again.
  @state() _toastDone = null;

  // True from a Save click until the host answers with saved, error or idle for that save's saveId.
  @state() _saving = false;

  // Message of the last save error while the editor is open; null hides the inline alert.
  @state() _saveError = null;

  // The saveId of the save awaiting a result; null when no save is pending. Results with another saveId are ignored.
  _pendingSaveId = null;

  // Counter for the saveId when crypto.randomUUID is unavailable (insecure contexts).
  _saveSeq = 0;

  _initialised = false;

  // Where focus goes when an overlay closes: {kind: 'row', id, action, index} or {kind: 'new'}.
  _trigger = null;

  // {id, index} of a deleted row while the host has not yet removed it from data.
  _pendingDelete = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
    }
    /* Inner root is the size container, so the @min-[...] layout rules below resolve against the template's width. */
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    /* Touch targets: 44px tall below a 40rem viewport. */
    @media (max-width: 39.99rem) {
      .btn-target {
        min-height: 44px;
      }
    }
    details > summary {
      list-style: none;
    }
    /* Touch target: the filters toggle is 44px tall below a 40rem viewport. */
    @media (max-width: 39.99rem) {
      .filters-summary {
        min-height: 44px;
      }
    }
    details > summary::-webkit-details-marker {
      display: none;
    }
    /* Saving: Save and Cancel stay focusable (aria-disabled, not disabled) but read as unavailable. !important beats the
       page's aiux-btn cursor, which comes from outside the shadow root. */
    .save-btn[aria-disabled='true'],
    .cancel-btn[aria-disabled='true'] {
      opacity: 0.6 !important;
      cursor: not-allowed !important;
    }
    .spin {
      display: inline-flex;
    }
    @media (prefers-reduced-motion: no-preference) {
      .spin {
        animation: spin calc(var(--duration-3xl) * 2) linear infinite;
      }
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @media (forced-colors: active) {
      .save-btn[aria-disabled='true'],
      .cancel-btn[aria-disabled='true'] {
        opacity: 1 !important;
        forced-color-adjust: none;
        border-style: dashed !important;
        border-color: ButtonText !important;
        color: ButtonText !important;
      }
      .spin {
        forced-color-adjust: none;
      }
    }
  `;

  willUpdate(changed) {
    if (changed.has('data') && !this._initialised && this._tabs().length) {
      this._initialised = true;
      const tabs = this._tabs();
      const wanted = this.data?.defaultTab;
      this._tab = tabs.some((tab) => tab.id === wanted) ? wanted : (tabs[0]?.id ?? '');
      const editor = this.data?.initialEditor;
      if (editor) {
        const row = this._rows().find((candidate) => candidate.id === editor.id);
        const mode = editor.mode ?? 'edit';
        this._editor = {mode, id: mode === 'edit' ? (editor.id ?? null) : null, values: mode === 'new' ? {} : {...(row ?? {})}};
      }
      const del = this.data?.initialDelete;
      if (del) this._deleting = this._rows().find((candidate) => candidate.id === del.id) ?? null;
    } else if (changed.has('data') && this._initialised && (changed.get('data')?.defaultTab ?? null) !== (this.data?.defaultTab ?? null)) {
      // A new defaultTab from the page replaces the local choice (invalid values fall back to the first tab).
      const tabs = this._tabs();
      const wanted = this.data?.defaultTab;
      this._switchTab(tabs.some((tab) => tab.id === wanted) ? wanted : (tabs[0]?.id ?? ''));
    }
    if (!this._tabs().some((tab) => tab.id === this._tab)) {
      this._tab = this._tabs()[0]?.id ?? '';
    }
    if (changed.has('data')) this._applySaveStatus(this.data?.editor?.saveStatus);
  }

  // Applies a host save result, but only while a save is pending. Setting state here does not schedule another update.
  _applySaveStatus(status) {
    if (!status || this._pendingSaveId === null || status.saveId !== this._pendingSaveId) return;
    if (!['saved', 'error', 'idle'].includes(status.state)) return;
    this._pendingSaveId = null;
    if (status.state === 'saved') {
      this._dismissEditor();
    } else if (status.state === 'error') {
      this._saving = false;
      if (!this._editor) return;
      this._saveError = status.message || i18n.getMessage('The record was not saved. Try again.');
      // The alert renders at the top of the panel body; bring it into view without moving focus off Save.
      this.updateComplete.then(() => this.renderRoot.querySelector('.save-error')?.scrollIntoView({block: 'nearest'}));
    } else {
      this._saving = false;
    }
  }

  updated(changed) {
    super.updated(changed);
    if (!changed.has('data') || !this._pendingDelete) return;
    const {id, index} = this._pendingDelete;
    if (this._rows().some((row) => row.id === id)) return;
    this._pendingDelete = null;
    const rows = this._rows();
    const next = rows[index] ?? rows[index - 1];
    if (next) this._focusRow(next.id);
    else this.renderRoot.querySelector('[data-new]')?.focus?.();
  }

  // Focuses the Edit action of one row once the data-table has rendered it.
  async _focusRow(id) {
    await this.updateComplete;
    const table = this.renderRoot.querySelector('[data-table]');
    await table?.updateComplete;
    requestAnimationFrame(() => {
      const row = deepQuery(table?.shadowRoot, `[data-id="${CSS.escape(id)}"]`);
      innerButton(row?.querySelectorAll('.action-btn')[0] ?? row?.querySelector('button'))?.focus?.();
    });
  }

  _tabs() {
    return Array.isArray(this.data?.tabs) ? this.data.tabs : [];
  }

  _current() {
    return this._tabs().find((tab) => tab.id === this._tab) ?? this._tabs()[0] ?? null;
  }

  _rows() {
    return this._current()?.rows ?? [];
  }

  // Focus target after an overlay closes: the trigger row's action, else the row that took its place, else New.
  _restoreFocus() {
    const trigger = this._trigger;
    this._trigger = null;
    this.updateComplete.then(() =>
      requestAnimationFrame(() => {
        this._focusTarget(trigger)?.focus?.();
      })
    );
  }

  _focusTarget(trigger) {
    const newButton = this.renderRoot.querySelector('[data-new]');
    if (!trigger || trigger.kind !== 'row') return innerButton(newButton);
    const table = this.renderRoot.querySelector('[data-table]');
    const rows = this._rows();
    const find = (id) => deepQuery(table?.shadowRoot, `[data-id="${CSS.escape(id)}"]`);
    let row = find(trigger.id);
    let index = ROW_ACTION_INDEX[trigger.action] ?? 0;
    if (!row && rows.length) {
      // The row is gone (deleted): the next row takes focus, else the previous one.
      const next = rows[trigger.index] ?? rows[trigger.index - 1];
      if (next) {
        row = find(next.id);
        index = 0;
      }
    }
    if (!row) return innerButton(newButton);
    const actions = row.querySelectorAll('.action-btn');
    return innerButton(actions[index] ?? row.querySelector('button'));
  }

  _onTabChange(event) {
    const id = event.detail?.id;
    if (!id || id === this._tab) return;
    this._switchTab(id);
    emit(this, 'dbp-admin:tab-change', {tab: id});
  }

  // Shows another tab and closes what belonged to the previous one: sort, editor, save state and delete confirmation.
  // Used by a user tab change and by a new defaultTab from the page, which emits nothing.
  _switchTab(id) {
    if (id === this._tab) return;
    this._tab = id;
    this._sort = null;
    this._editor = null;
    this._pendingSaveId = null;
    this._saving = false;
    this._saveError = null;
    this._deleting = null;
    this._pendingDelete = null;
  }

  _onSort(event) {
    this._sort = {key: event.detail.key, dir: event.detail.dir};
  }

  _onRowAction(event) {
    const tab = this._current();
    const {id, action} = event.detail;
    const index = tab.rows.findIndex((row) => row.id === id);
    if (index < 0) return;
    this._trigger = {kind: 'row', id, action, index};
    if (action === 'edit') {
      this._openEditor({mode: 'edit', id, values: {...tab.rows[index]}});
    } else if (action === 'delete') {
      this._deleting = tab.rows[index];
    }
  }

  _onNew() {
    this._trigger = {kind: 'new'};
    this._openEditor({mode: 'new', values: {}});
  }

  _openEditor(editor) {
    this._pendingSaveId = null;
    this._saving = false;
    this._saveError = null;
    this._editor = editor;
  }

  _onRefresh() {
    emit(this, 'dbp-admin:refresh', {tab: this._current()?.id ?? ''});
  }

  // Cancel, Escape, the scrim and the close button: the user leaves the editor without a save result.
  // While a save is in flight they are ignored, so a late error still reaches an open panel.
  _closeEditor() {
    if (!this._editor) return;
    if (this._saving) {
      this._keepEditorOpen();
      return;
    }
    this._dismissEditor();
  }

  // The overlay closes itself on a native close and resyncs its open; set it back while a save is pending.
  // A reopen moves focus into the dialog, so focus goes back to Save once the panel has rendered.
  async _keepEditorOpen() {
    const panel = this.renderRoot.querySelector('[data-editor-panel]');
    if (!panel) return;
    const wasClosed = !panel.open;
    panel.open = true;
    if (!wasClosed) return;
    await panel.updateComplete;
    this.renderRoot.querySelector('.save-btn')?.focus();
  }

  // Closes the editor and returns focus to the control that opened it. A no-op when it is already closed.
  _dismissEditor() {
    this._pendingSaveId = null;
    this._saving = false;
    this._saveError = null;
    if (!this._editor) return;
    this._editor = null;
    this._restoreFocus();
  }

  _submitEditor() {
    this.renderRoot.querySelector('[data-editor-form]')?.submit?.();
  }

  // Emits the save with a new saveId and keeps the panel open in its saving state; the host echoes the saveId in data.editor.saveStatus.
  _onSave(event) {
    const tab = this._current();
    const mode = this._editor?.mode ?? 'edit';
    const saveId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${++this._saveSeq}`;
    this._pendingSaveId = saveId;
    this._saving = true;
    this._saveError = null;
    // The row the editor was opened for (edit mode), so the page can find it even when the identity field changed.
    const id = mode === 'edit' ? (this._editor?.id ?? null) : null;
    emit(this, 'dbp-admin:save', {entity: tab.id, values: event.detail.values, mode, saveId, id});
  }

  _cancelDelete() {
    if (!this._deleting) return;
    this._deleting = null;
    this._restoreFocus();
  }

  _confirmDelete() {
    const tab = this._current();
    const row = this._deleting;
    if (!row) return;
    const index = tab.rows.findIndex((candidate) => candidate.id === row.id);
    this._pendingDelete = {id: row.id, index};
    emit(this, 'dbp-admin:delete', {entity: tab.id, id: row.id});
    this._deleting = null;
    this._restoreFocus();
  }

  _onFilterApply(event) {
    emit(this, 'dbp-admin:filters-apply', {tab: this._current().id, conditions: event.detail.conditions});
  }

  _onFilterClear() {
    emit(this, 'dbp-admin:filters-apply', {tab: this._current().id, conditions: []});
  }

  _onPillRemove(event) {
    const tab = this._current();
    const conditions = tab.applied.filter((_, index) => String(index) !== String(event.detail.id));
    emit(this, 'dbp-admin:filters-apply', {tab: tab.id, conditions});
  }

  _onPage(event) {
    const tab = this._current();
    if ((tab.pagination?.pageCount ?? 1) > 1) {
      emit(this, 'dbp-admin:page-change', {tab: tab.id, page: event.detail.page});
    }
  }

  _toast() {
    const toast = this.data?.toast;
    if (!toast?.message || toast === this._toastDone) return nothing;
    return html`<aiux-toast-notification
      type=${toast.tone ?? 'success'}
      message=${toast.message}
      position="bottom-end"
      duration="5000"
      @toast-dismiss=${() => {
        this._toastDone = toast;
      }}
    ></aiux-toast-notification>`;
  }

  _editorPanel(tab) {
    const editor = this._editor;
    const form = this.data?.forms?.[tab.id] ?? {fields: []};
    const labels = labelsOf(tab);
    const heading = editor?.mode === 'new' ? labels.new : labels.edit;
    const saving = this._saving;
    return html`<x-2350307-dashboar-dashboard-boilerplate-overlay-panel
      data-editor-panel
      placement="end"
      heading=${heading}
      close-label=${i18n.getMessage('Close form')}
      ?open=${Boolean(editor)}
      @dbp-overlay-panel:close=${() => this._closeEditor()}
    >
      ${editor && this._saveError !== null
        ? html`<aiux-alert-message
            class="save-error"
            type="error"
            alert-title=${i18n.getMessage('Save failed')}
            message=${this._saveError}
          ></aiux-alert-message>`
        : nothing}
      ${editor
        ? html`<x-2350307-dashboar-dashboard-boilerplate-entity-form
            data-editor-form
            .fields=${form.fields ?? []}
            .values=${editor.values}
            .saving=${saving}
            mode=${editor.mode}
            entity=${tab.entity}
            hide-heading
            external-actions
            @dbp-entity-form:save=${(event) => this._onSave(event)}
          ></x-2350307-dashboar-dashboard-boilerplate-entity-form>`
        : nothing}
      <div slot="footer" class="flex w-full flex-wrap justify-end gap-2">
        <button
          type="button"
          class="aiux-btn btn-target cancel-btn ${FOCUS_RING}"
          aria-disabled=${saving ? 'true' : 'false'}
          @click=${() => this._closeEditor()}
        >${i18n.getMessage('Cancel')}</button>
        <button
          type="button"
          class="aiux-btn aiux-btn-primary btn-target save-btn inline-flex items-center gap-2 ${FOCUS_RING}"
          aria-disabled=${saving ? 'true' : 'false'}
          aria-busy=${saving ? 'true' : 'false'}
          @click=${() => this._submitEditor()}
        >
          ${saving ? html`<span class="spin" aria-hidden="true">${icon({name: 'arrow-clockwise', size: 'sm'})}</span>` : nothing}
          <span>${saving ? i18n.getMessage('Saving…') : labelsOf(tab).save}</span>
        </button>
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-overlay-panel>`;
  }

  _deletePanel(tab) {
    const row = this._deleting;
    const name = row ? String(row[tab.nameKey] ?? row.id) : '';
    return html`<x-2350307-dashboar-dashboard-boilerplate-confirm-dialog
      ?open=${Boolean(row)}
      heading=${labelsOf(tab).deleteHeading}
      message=${i18n.getMessage('“{0}” will be removed for everyone. This can’t be undone.', [name])}
      confirm-label=${i18n.getMessage('Delete')}
      cancel-label=${i18n.getMessage('Cancel')}
      tone="danger"
      @dbp-confirm-dialog:confirm=${() => this._confirmDelete()}
      @dbp-confirm-dialog:cancel=${() => this._cancelDelete()}
    ></x-2350307-dashboar-dashboard-boilerplate-confirm-dialog>`;
  }

  _filters(tab) {
    const applied = Array.isArray(tab.applied) ? tab.applied : [];
    const pills = applied.map((condition, index) => ({
      id: String(index),
      label: conditionLabel(condition, tab.filterFields ?? [])
    }));
    return html`<details class="rounded-field border border-[var(--color-border-subtle)] bg-base-200" open>
        <summary class="filters-summary flex cursor-pointer items-center gap-2 px-3 py-2.5 text-[13px] font-semibold ${FOCUS_RING}">
          ${icon({name: 'filter', size: 'sm'})}
          ${i18n.getMessage('Field filters ({0} applied)', [String(applied.length)])}
        </summary>
        <div class="px-3 pb-3">
          <x-2350307-dashboar-dashboard-boilerplate-condition-builder
            .fields=${tab.filterFields ?? []}
            .applied=${applied}
            @dbp-condition-builder:apply=${(event) => this._onFilterApply(event)}
            @dbp-condition-builder:clear=${() => this._onFilterClear()}
          ></x-2350307-dashboar-dashboard-boilerplate-condition-builder>
        </div>
      </details>
      ${pills.length
        ? html`<x-2350307-dashboar-dashboard-boilerplate-applied-filters
            .filters=${pills}
            @dbp-applied-filters:remove=${(event) => this._onPillRemove(event)}
            @dbp-applied-filters:clear=${() => this._onFilterClear()}
          ></x-2350307-dashboar-dashboard-boilerplate-applied-filters>`
        : nothing}`;
  }

  // The record count in words: one complete message for one record, another for the rest.
  _recordCount(count) {
    return count === 1
      ? i18n.getMessage('1 record found')
      : i18n.getMessage('{0} records found', [formatValue(count, 'integer')]);
  }

  _section(tab) {
    const rows = Array.isArray(tab.rows) ? tab.rows : [];
    const pagination = tab.pagination ?? {page: 1, pageCount: 1, pageSize: 25};
    const showCount = !['loading', 'error'].includes(tab.state);
    return html`<div role="tabpanel" aria-label=${tab.label ?? ''}>
    <x-2350307-dashboar-dashboard-boilerplate-section-card
      heading=${tab.title ?? ''}
      description=${tab.description ?? ''}
      heading-level="2"
    >
      <div slot="actions" class="flex flex-wrap items-center gap-2">
        ${showCount
          ? html`<span class="hidden text-[13px] text-text-secondary @min-[40rem]:inline" role="status">${this._recordCount(rows.length)}</span>`
          : nothing}
        <button
          type="button"
          class="aiux-btn aiux-btn-sm aiux-btn-square btn-target ${FOCUS_RING}"
          aria-label=${i18n.getMessage('Refresh')}
          @click=${() => this._onRefresh()}
        >${icon({name: 'arrow-clockwise', size: 'sm'})}</button>
        <button
          type="button"
          data-new
          class="aiux-btn aiux-btn-sm aiux-btn-primary btn-target ${FOCUS_RING}"
          @click=${() => this._onNew()}
        >${icon({name: 'plus', size: 'sm'})}${labelsOf(tab).new}</button>
      </div>
      <div class="flex flex-col gap-3">
        ${this._filters(tab)}
        <x-2350307-dashboar-dashboard-boilerplate-data-table
          data-table
          .columns=${tab.columns ?? []}
          .rows=${rows}
          .sort=${this._sort}
          .rowActions=${[
            {id: 'edit', label: i18n.getMessage('Edit'), icon: 'pencil'},
            {id: 'delete', label: i18n.getMessage('Delete'), icon: 'trash', tone: 'error'}
          ]}
          .mobileList=${{titleKey: tab.nameKey, lineKeys: tab.mobileKeys ?? [], trailing: 'action'}}
          mobile-layout="list"
          caption=${tab.tableLabel ?? ''}
          .minWidth=${TABLE_MIN_WIDTH}
          state=${tab.state ?? 'ready'}
          empty-heading=${tab.emptyHeading ?? ''}
          empty-body=${tab.emptyBody ?? ''}
          @dbp-data-table:sort-change=${(event) => this._onSort(event)}
          @dbp-data-table:row-action=${(event) => this._onRowAction(event)}
          @dbp-data-table:retry=${() => this._onRefresh()}
        ></x-2350307-dashboar-dashboard-boilerplate-data-table>
      </div>
      <div slot="footer" class="border-t border-[var(--color-border-subtle)] px-4 py-3">
        <x-2350307-dashboar-dashboard-boilerplate-pagination
          mode="simple"
          .page=${pagination.page ?? 1}
          .pageCount=${pagination.pageCount ?? 1}
          .pageSize=${pagination.pageSize ?? 25}
          summary=${i18n.getMessage('Page {0} of {1} · {2} per page', [formatValue(pagination.page ?? 1, 'integer'), formatValue(pagination.pageCount ?? 1, 'integer'), formatValue(pagination.pageSize ?? 25, 'integer')])}
          @dbp-pagination:page-change=${(event) => this._onPage(event)}
        ></x-2350307-dashboar-dashboard-boilerplate-pagination>
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>
    </div>`;
  }

  render() {
    const header = this.data?.header ?? {};
    const tab = this._current();
    const tabItems = this._tabs().map((item) => ({id: item.id, label: item.label, iconStart: item.icon}));
    return html`<div class="root">
      <div class="flex min-h-dvh flex-col gap-6 bg-base-200 p-4 @min-[40rem]:p-6 @min-[64rem]:p-8">
        <x-2350307-dashboar-dashboard-boilerplate-page-header
          eyebrow=${header.eyebrow ?? ''}
          heading=${header.title ?? ''}
          lead=${header.lead ?? ''}
        ></x-2350307-dashboar-dashboard-boilerplate-page-header>
        ${this._toast()}
        <aiux-tab-group
          tablist-label=${i18n.getMessage('Admin sections')}
          variant="bordered"
          .tabs=${tabItems}
          .activeTab=${this._tab}
          @aiux-tab-group:tab-change=${(event) => this._onTabChange(event)}
        ></aiux-tab-group>
        ${tab ? this._section(tab) : nothing}
        ${tab ? this._editorPanel(tab) : nothing}
        ${tab ? this._deletePanel(tab) : nothing}
      </div>
    </div>`;
  }
}
