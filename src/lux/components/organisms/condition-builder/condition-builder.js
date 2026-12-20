import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../atoms/icon-button/icon-button.js';
import {emit} from '../../shared/events.js';
import {formatValue, resolveLocale} from '../../shared/format.js';

let instances = 0;
let rowIds = 0;

// Used when the host passes no usable max.
const DEFAULT_MAX = 12;

// Focus ring for each control. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const DEFAULT_OPERATORS = {
  text: ['contains', 'equals', 'starts_with', 'is_empty', 'is_not_empty'],
  number: ['equals', 'greater_than', 'less_than', 'is_empty'],
  boolean: ['equals']
};

const FIELD_TYPES = Object.keys(DEFAULT_OPERATORS);

// Operators that take no value ("is empty", "is not empty").
const isValueless = (operator) => operator.startsWith('is_');

const typeOf = (field) => (FIELD_TYPES.includes(field?.type) ? field.type : 'text');

// Translated labels for operator keys. Keys are stable identifiers the page maps to its own query.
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

/**
 * Presentational builder for structured filter conditions. Each row is a field,
 * an operator and a value, all joined with "and". Conditions carry allowlisted
 * field keys only; the page maps them to its own query, so the component never
 * emits an encoded query. Edits stay local until Apply: validation runs after a
 * value field is left or Apply is pressed, and Apply with an error focuses the
 * first invalid value and emits nothing. Clear empties the rows and emits clear.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-condition-builder')
export default class ConditionBuilder extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Fields the user can filter on: key, label and type (text, number or boolean)')})
  fields = [];

  @property({type: Array, description: i18n.getMessage('Applied conditions: field, operator and value')})
  applied = [];

  @property({type: Number, description: i18n.getMessage('Maximum number of conditions; Add filter is disabled at the maximum')})
  max = 12;

  @property({type: Object, description: i18n.getMessage('Operator keys per field type; the default covers text, number and boolean')})
  operators = DEFAULT_OPERATORS;

  // The draft rows: {id, field, operator, value, touched}. Rebuilt from `applied` when it changes.
  @state() _rows = [];

  _uid = `cb-${++instances}`;

  // The fields and applied content the draft was last built from; a rebuild happens only when it changes.
  _sourceKey = null;

  // Element to focus after the next render: {rowId, control} or 'add'.
  _focusTarget = null;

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
    /* Spacing is set by margins, not gap: the always-present alert container must take no space when empty. */
    .cb {
      display: flex;
      flex-direction: column;
      gap: 0;
      min-width: 0;
      padding: 12px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
      background: var(--color-base-200);
      color: var(--color-base-content);
    }
    .rows {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
      margin-block-end: 12px;
    }
    /* Narrow: the row stacks field, operator and value, with the remove button beside them. */
    .row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 2.75rem;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .join {
      grid-column: 1;
      grid-row: 1;
      font-size: 12px;
      color: var(--color-text-tertiary);
    }
    .field {
      grid-column: 1;
      grid-row: 2;
    }
    .op {
      grid-column: 1;
      grid-row: 3;
    }
    .val {
      grid-column: 1;
      grid-row: 4;
      min-width: 0;
      max-width: 100%;
    }
    .val-wrap {
      position: relative;
      display: block;
    }
    .val-icon {
      position: absolute;
      inset-block: 0;
      inset-inline-end: 0;
      display: flex;
      align-items: center;
      padding-inline-end: 8px;
      color: var(--color-error);
      pointer-events: none;
    }
    /* Stacked: the remove button sits on the field's row, top-aligned with the first control. */
    .remove {
      grid-column: 2;
      grid-row: 2;
      align-self: start;
    }
    /* Border-box and full width so each control fills its grid cell instead of overflowing into the next. */
    .field,
    .op,
    .val-input,
    select.val {
      box-sizing: border-box;
      width: 100%;
    }
    .field,
    .op {
      min-width: 0;
      max-width: 100%;
      text-overflow: ellipsis;
    }
    .val-input {
      text-overflow: ellipsis;
      overflow: hidden;
    }
    .val-input:disabled {
      opacity: 0.6;
    }
    /* The base-select rendering ignores end padding, so the selected text runs under the chevron.
       Auto appearance honours the padding and clips long labels with an ellipsis (as select-field does). */
    select {
      appearance: auto;
      background-image: none;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .count {
      font-size: 12px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .all {
      margin: 0 0 12px;
      font-size: 12px;
      color: var(--color-text-tertiary);
    }
    .dirty {
      font-size: 12px;
      color: var(--color-text-secondary);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-inline-start: auto;
    }
    /* The message text stays in the primary text colour (the error colour is under 4.5:1 on this box);
       the icon in the error colour carries the error tone. */
    .summary {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin: 0;
      font-size: 12px;
      color: var(--color-base-content);
      overflow-wrap: anywhere;
    }
    .summary:not(:empty) {
      margin-block-start: 12px;
    }
    .error-icon {
      flex: none;
      color: var(--color-error);
      margin-block-start: 1px;
    }
    /* Wide: one line per condition, as the board's Admin field filters (a 696px tablet card gives 580px). Layout only. */
    @container (min-width: 34rem) {
      .row {
        grid-template-columns: 3.5rem minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 2rem;
      }
      .join,
      .field,
      .op,
      .val,
      .remove {
        grid-column: auto;
        grid-row: auto;
      }
    }
    /* Touch targets follow the viewport, not the component: a narrow wrapper on a wide screen keeps its compact controls. */
    @media (max-width: 39.99rem) {
      .field,
      .op,
      .val-input,
      select.val,
      .add,
      .clear,
      .apply {
        min-height: 44px;
      }
      /* A phone-width viewport can still hold the one-line layout (container at least 34rem): widen the remove column for its 44px button. */
      @container (min-width: 34rem) {
        .row {
          grid-template-columns: 3.5rem minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 2.75rem;
        }
      }
    }
    @media (forced-colors: active) {
      .cb {
        border: 1px solid CanvasText;
      }
      :focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  willUpdate(changed) {
    const sourceKey = JSON.stringify([this.fields, this.applied]);
    if (sourceKey !== this._sourceKey) {
      // Rebuild only when the content changes; an equal array from the host keeps the user's edits.
      this._sourceKey = sourceKey;
      this._rows = this._rowsFrom(this.applied);
    } else if (changed.has('max') && this._rows.length > this._limit()) {
      this._rows = this._rows.slice(0, this._limit());
    }
  }

  // The maximum row count; a missing or non-numeric max falls back to the default.
  _limit() {
    return Number.isFinite(this.max) ? Math.max(0, Math.floor(this.max)) : DEFAULT_MAX;
  }

  updated(changed) {
    super.updated(changed);
    const target = this._focusTarget;
    if (!target) return;
    this._focusTarget = null;
    const control =
      target === 'add'
        ? this.renderRoot.querySelector('.add')
        : this.renderRoot.querySelector(`[data-row="${target.rowId}"] [data-control="${target.control}"]`);
    control?.focus();
  }

  _fieldList() {
    return Array.isArray(this.fields) ? this.fields.filter((field) => field && typeof field.key === 'string') : [];
  }

  _fieldFor(key) {
    return this._fieldList().find((field) => field.key === key);
  }

  _operatorsFor(type) {
    const map = {...DEFAULT_OPERATORS, ...(this.operators ?? {})};
    return Array.isArray(map[type]) ? map[type] : [];
  }

  // Keeps only conditions on allowlisted fields, with operators valid for the field type.
  _sanitize(conditions) {
    if (!Array.isArray(conditions)) return [];
    return conditions.flatMap((condition) => {
      const field = this._fieldFor(condition?.field);
      if (!field) return [];
      const type = typeOf(field);
      const operators = this._operatorsFor(type);
      const operator = operators.includes(condition.operator) ? condition.operator : (operators[0] ?? '');
      const raw = condition.value === undefined || condition.value === null ? '' : String(condition.value);
      const value = type === 'boolean' ? (raw === 'false' ? 'false' : 'true') : raw;
      return [{field: field.key, operator, value}];
    });
  }

  // Rows loaded from the host are already committed, so they show errors at once.
  _rowsFrom(applied) {
    return this._sanitize(applied)
      .slice(0, this._limit())
      .map((condition) => ({...condition, id: ++rowIds, touched: true}));
  }

  _newRow() {
    const field = this._fieldList()[0];
    if (!field) return null;
    const type = typeOf(field);
    const [operator = ''] = this._operatorsFor(type);
    return {id: ++rowIds, field: field.key, operator, value: type === 'boolean' ? 'true' : '', touched: false};
  }

  _typeOfRow(row) {
    return typeOf(this._fieldFor(row.field));
  }

  // Empty, or not a finite number for a number field, is invalid unless the operator takes no value.
  _isInvalid(row) {
    if (isValueless(row.operator)) return false;
    const value = row.value.trim();
    if (value === '') return true;
    return this._typeOfRow(row) === 'number' && !Number.isFinite(Number(value));
  }

  _showsError(row) {
    return row.touched && this._isInvalid(row);
  }

  _payload(rows) {
    return rows.map((row) => ({
      field: row.field,
      operator: row.operator,
      value: isValueless(row.operator) ? '' : row.value.trim()
    }));
  }

  // Rows that are complete, compared with what the host has applied.
  _dirty() {
    const complete = this._rows.filter((row) => !this._isInvalid(row));
    const applied = this._sanitize(this.applied).filter((condition) => !this._isInvalid(condition));
    return JSON.stringify(this._payload(complete)) !== JSON.stringify(this._payload(applied));
  }

  _updateRow(id, patch) {
    this._rows = this._rows.map((row) => (row.id === id ? {...row, ...patch} : row));
  }

  _onField(row, key) {
    const field = this._fieldFor(key);
    if (!field) return;
    const type = typeOf(field);
    const [operator = ''] = this._operatorsFor(type);
    // A changed type clears the value; a boolean always holds true or false.
    let value = '';
    if (type === 'boolean') value = 'true';
    else if (type === this._typeOfRow(row)) value = row.value;
    this._updateRow(row.id, {field: key, operator, value});
  }

  _addRow() {
    if (this._rows.length >= this._limit()) return;
    const row = this._newRow();
    if (!row) return;
    this._rows = [...this._rows, row];
    this._focusTarget = {rowId: row.id, control: 'field'};
  }

  // Focus moves to the next row, else the previous one, else Add filter.
  _removeRow(id) {
    const index = this._rows.findIndex((row) => row.id === id);
    if (index < 0) return;
    const next = this._rows[index + 1] ?? this._rows[index - 1] ?? null;
    this._rows = this._rows.filter((row) => row.id !== id);
    this._focusTarget = next ? {rowId: next.id, control: 'field'} : 'add';
  }

  _clear() {
    this._rows = [];
    emit(this, 'dbp-condition-builder:clear', {});
  }

  _apply() {
    this._rows = this._rows.map((row) => ({...row, touched: true}));
    const firstInvalid = this._rows.find((row) => this._isInvalid(row));
    if (firstInvalid) {
      this._focusTarget = {rowId: firstInvalid.id, control: 'value'};
      return;
    }
    emit(this, 'dbp-condition-builder:apply', {conditions: this._payload(this._rows)});
  }

  _row(row, index, summaryId) {
    const n = index + 1;
    const field = this._fieldFor(row.field);
    const type = typeOf(field);
    const operators = this._operatorsFor(type);
    const invalid = this._showsError(row);
    const valueless = isValueless(row.operator);
    const invalidAttrs = {
      'aria-invalid': invalid ? 'true' : nothing,
      'aria-describedby': invalid ? summaryId : nothing
    };
    const invalidClass = invalid ? 'aiux-input-error' : '';
    // pe-8 keeps the selected text clear of the chevron; ellipsis keeps long labels on one line (title holds the full text).
    const selectClass = `aiux-select aiux-select-sm ${FOCUS_RING} w-full pe-8 overflow-hidden text-ellipsis whitespace-nowrap`;
    const valueControl =
      type === 'boolean'
        ? html`<select
            class="val ${selectClass}"
            data-control="value"
            aria-label=${i18n.getMessage('Filter {0} value', [n])}
            @change=${(event) => this._updateRow(row.id, {value: event.target.value})}
          >
            <option value="true" .selected=${row.value !== 'false'}>${i18n.getMessage('Yes')}</option>
            <option value="false" .selected=${row.value === 'false'}>${i18n.getMessage('No')}</option>
          </select>`
        : html`<span class="val val-wrap">
            <input
              class="val-input aiux-input aiux-input-sm ${FOCUS_RING} ${invalidClass} w-full pe-8"
              data-control="value"
              type=${type === 'number' ? 'number' : 'text'}
              step=${type === 'number' ? 'any' : nothing}
              aria-label=${i18n.getMessage('Filter {0} value', [n])}
              placeholder=${i18n.getMessage('Value')}
              title=${row.value || nothing}
              ?disabled=${valueless}
              .value=${valueless ? '' : row.value}
              aria-invalid=${invalidAttrs['aria-invalid']}
              aria-describedby=${invalidAttrs['aria-describedby']}
              @input=${(event) => this._updateRow(row.id, {value: event.target.value})}
              @blur=${() => this._updateRow(row.id, {touched: true})}
            />
            ${invalid
              ? html`<span class="val-icon" aria-hidden="true">${icon({name: 'triangle-exclamation', size: 'sm'})}</span>`
              : nothing}
          </span>`;
    return html`<div class="row" data-row=${row.id}>
      <span class="join">${index === 0 ? i18n.getMessage('Where') : i18n.getMessage('and')}</span>
      <select
        class="field ${selectClass}"
        data-control="field"
        aria-label=${i18n.getMessage('Filter {0} field', [n])}
        title=${field?.label ?? nothing}
        @change=${(event) => this._onField(row, event.target.value)}
      >
        ${this._fieldList().map(
          (option) => html`<option value=${option.key} .selected=${option.key === row.field}>${option.label}</option>`
        )}
      </select>
      <select
        class="op ${selectClass}"
        data-control="operator"
        aria-label=${i18n.getMessage('Filter {0} operator', [n])}
        title=${operatorLabel(row.operator)}
        @change=${(event) => this._updateRow(row.id, {operator: event.target.value})}
      >
        ${operators.map(
          (operator) => html`<option value=${operator} .selected=${operator === row.operator}>${operatorLabel(operator)}</option>`
        )}
      </select>
      ${valueControl}
      <x-2350307-dashboar-dashboard-boilerplate-icon-button
        class="remove"
        icon="close"
        label=${i18n.getMessage('Remove filter {0}', [n])}
        @dbp-icon-button:click=${() => this._removeRow(row.id)}
      ></x-2350307-dashboar-dashboard-boilerplate-icon-button>
    </div>`;
  }

  render() {
    const rows = this._rows;
    const count = rows.length;
    const limit = this._limit();
    const atMax = count >= limit;
    const summaryId = `${this._uid}-error`;
    const errorRows = rows.map((row, index) => ({row, n: String(index + 1)})).filter(({row}) => this._showsError(row));
    const hasError = errorRows.length > 0;
    const numbers = errorRows.map(({n}) => n);
    // Names the invalid rows; several rows are joined as a list in the page's locale.
    const errorText = numbers.length > 1
      ? i18n.getMessage('Enter a value for filters {0}, or choose “Is empty”.', [
          new Intl.ListFormat(resolveLocale(), {style: 'long', type: 'conjunction'}).format(numbers)
        ])
      : i18n.getMessage('Enter a value for filter {0}, or choose “Is empty”.', [numbers[0] ?? '']);
    const canAdd = this._fieldList().length > 0;
    // The role="alert" container above is always rendered, so the message is announced when it fills in.
    // eslint-disable-next-line @servicenow/aiux-a11y/error-message-has-live-region -- the enclosing role="alert" container is the live region
    const summary = hasError ? html`<span class="error-icon">${icon({name: 'triangle-exclamation', size: 'sm'})}</span>${errorText}` : nothing;
    return html`<div class="root">
      <div class="cb">
        ${count
          ? html`<div class="rows" role="group" aria-label=${i18n.getMessage('Filter conditions')}>
              ${rows.map((row, index) => this._row(row, index, summaryId))}
            </div>
            <p class="all">${i18n.getMessage('All conditions must match')}</p>`
          : nothing}
        <div class="foot">
          <button
            type="button"
            class="add aiux-btn aiux-btn-sm ${FOCUS_RING}"
            ?disabled=${atMax || !canAdd}
            @click=${this._addRow}
          >
            ${icon({name: 'plus', size: 'sm'})}${i18n.getMessage('Add filter')}
          </button>
          <span class="count">
            ${limit === 1
              ? i18n.getMessage('{0} of 1 condition', [formatValue(count, 'integer')])
              : i18n.getMessage('{0} of {1} conditions', [formatValue(count, 'integer'), formatValue(limit, 'integer')])}
          </span>
          <span class="actions">
            <button type="button" class="clear aiux-btn aiux-btn-sm aiux-btn-ghost ${FOCUS_RING}" @click=${this._clear}>
              ${i18n.getMessage('Clear filters')}
            </button>
            <button type="button" class="apply aiux-btn aiux-btn-sm aiux-btn-primary ${FOCUS_RING}" @click=${this._apply}>
              ${i18n.getMessage('Apply filters')}
            </button>
          </span>
          <span role="status" class="dirty">${this._dirty() ? i18n.getMessage('Not applied yet') : nothing}</span>
        </div>
        <div id=${summaryId} role="alert" class="summary">${summary}</div>
      </div>
    </div>`;
  }
}
