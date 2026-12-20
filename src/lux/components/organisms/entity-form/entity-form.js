import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../molecules/text-field/text-field.js';
import '../../molecules/select-field/select-field.js';
import '../../molecules/cascade-select/cascade-select.js';
import '../../molecules/tag-input/tag-input.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for every focusable control in this component (conventions: explicit form).
const FOCUS_RING =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

// Empty value per field type; a cascade has one slot per level.
function emptyValue(field) {
  if (field.type === 'tags') return [];
  if (field.type === 'cascade') return Array.from({length: field.levels?.length ?? 0}, () => '');
  if (field.type === 'toggle') return false;
  return '';
}

// Options as {value, label}; plain strings are accepted and used for both.
function normalizeOptions(options) {
  return (Array.isArray(options) ? options : []).map((option) =>
    typeof option === 'string'
      ? {value: option, label: option}
      : {value: String(option.value), label: String(option.label ?? option.value), disabled: Boolean(option.disabled)}
  );
}

// True when a required field has no usable value. A cascade needs every level chosen.
function isBlank(field, value) {
  if (field.type === 'tags') return !Array.isArray(value) || value.length === 0;
  if (field.type === 'cascade') {
    return !Array.isArray(value) || value.length < (field.levels?.length ?? 0) || value.some((level) => !level);
  }
  return String(value ?? '').trim() === '';
}

// Depth-first search for the first control, descending into shadow roots of custom fields.
function findControl(root, selector = 'input:not([type="hidden"]), select, textarea') {
  if (!root) return null;
  const direct = root.querySelector(selector);
  if (direct) return direct;
  for (const el of root.querySelectorAll('*')) {
    if (el.shadowRoot) {
      const found = findControl(el.shadowRoot, selector);
      if (found) return found;
    }
  }
  return null;
}

// Groups consecutive fields that share a `group` into one fieldset.
function groupFields(fields) {
  const blocks = [];
  for (const field of fields) {
    const last = blocks.at(-1);
    if (field.group && last?.group === field.group) last.fields.push(field);
    else blocks.push({group: field.group || '', fields: [field]});
  }
  return blocks;
}

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Editor for one entity (for example an Admin widget). The form keeps a draft copy of
 * `values`; edits go into the draft and nothing is saved until the host accepts
 * `dbp-entity-form:save`, then sets `saving` back to false and `values` to the saved record.
 * Validation runs on submit and on each touched field.
 *
 * `submitted` shows the validation errors without an interaction. The host resets it to
 * false when it has handled the result (the component also clears its own submit state
 * whenever `values` or `fields` change).
 *
 * Footer slot usage: set `external-actions` to render no footer, then place Cancel and
 * Save in the `footer` slot of an `overlay-panel` that contains this form. Those buttons
 * call the public `submit()` and `cancel()` methods; `dirty` is a read-only getter for
 * their state. Pressing Enter in a single-line field also calls `submit()`.
 *
 * `hide-heading` omits the h2 when a panel already shows the title; the form is then
 * named by `heading` (for example "Edit widget") through aria-label.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-entity-form')
export default class EntityForm extends AIUXElement {
  @property({
    type: Array,
    description: i18n.getMessage('Fields as {name, label, type, required?, options?, hint?, levels?, tree?, suggestions?, group?, span?} objects')
  })
  fields = [];

  @property({type: Object, description: i18n.getMessage('Saved values keyed by field name')})
  values = {};

  @property({type: String, description: i18n.getMessage('Mode: edit or new')})
  mode = 'edit';

  @property({type: String, description: i18n.getMessage('Entity name used in the title and the save button, for example widget')})
  entity = '';

  @property({type: Boolean, description: i18n.getMessage('A save is in progress; blocks a second submit')})
  saving = false;

  @property({
    type: Boolean,
    description: i18n.getMessage('Show validation errors now, as after a submit attempt; the host resets it')
  })
  submitted = false;

  @property({
    type: Boolean,
    attribute: 'external-actions',
    description: i18n.getMessage('Render no footer; the panel footer calls submit() and cancel()')
  })
  externalActions = false;

  @property({
    type: Boolean,
    attribute: 'hide-heading',
    description: i18n.getMessage('Omit the visible title; the panel supplies it and the form is named by the heading')
  })
  hideHeading = false;

  @state() _draft = {};

  @state() _dirty = false;

  @state() _touched = new Set();

  @state() _submitted = false;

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
    .ef {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      min-width: 0;
    }
    .span-2,
    .group {
      grid-column: 1 / -1;
    }
    .group {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
      min-width: 0;
      margin: 0;
      padding: 12px 14px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-field, 8px);
    }
    .group > legend {
      padding: 0 6px;
      font-size: 13px;
      font-weight: 600;
    }
    .toggle {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
      min-height: 24px;
      font-size: 13px;
      font-weight: 500;
    }
    .toggle-label {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .hint {
      margin: 0;
      font-size: 12px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .summary {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      min-width: 0;
      padding: 12px 14px;
      border: 1px solid var(--color-error);
      border-radius: var(--radius-field, 8px);
      background: color-mix(in oklab, var(--color-error) 12%, var(--color-base-100));
      color: var(--color-text-primary);
    }
    .summary:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .summary p {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .summary ul {
      margin: 4px 0 0;
      padding-inline-start: 18px;
      font-size: 13px;
    }
    .summary-link {
      min-height: 24px;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--color-text-primary);
      font: inherit;
      text-align: start;
      text-decoration: underline;
      overflow-wrap: anywhere;
      cursor: pointer;
    }
    .head {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .title {
      margin: 0;
      font-size: 20px;
      line-height: 28px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .caption {
      margin: 0;
      font-size: 12px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    /* Buttons carry their own spacing so an empty status adds no gap while clean. */
    .foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      min-width: 0;
      padding-block-start: 12px;
      border-top: 1px solid var(--color-border-subtle);
    }
    .foot > .aiux-btn + .aiux-btn {
      margin-inline-start: 8px;
    }
    .dirty {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 24px;
      min-width: 0;
      font-size: 12px;
      color: var(--color-text-secondary);
    }
    .dirty.is-dirty {
      margin-inline-end: auto;
      padding-inline-end: 8px;
    }
    .dirty-dot {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      background: var(--color-warning);
    }
    .dirty-dot[hidden] {
      display: none;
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
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    /* Two columns once the form has the room (28rem); one column below that. */
    @container (min-width: 28rem) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    /* Touch targets follow the viewport (device size), never the component width. */
    @media (max-width: 39.99rem) {
      .aiux-btn,
      .toggle-row,
      .summary-link {
        min-height: 44px;
      }
      .foot .aiux-btn {
        flex: 1 1 auto;
      }
    }
    @media (forced-colors: active) {
      .summary {
        border-color: CanvasText;
      }
      .dirty-dot {
        forced-color-adjust: none;
        background: CanvasText;
      }
      .ef button:focus-visible,
      .ef input:focus-visible,
      .ef .summary:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  willUpdate(changed) {
    // A new saved record or new fields replace the draft. An identical record is ignored,
    // so re-rendering the host does not discard edits.
    const valuesChanged = changed.has('values') && !sameJson(changed.get('values'), this.values);
    const fieldsChanged = changed.has('fields') && !sameJson(changed.get('fields'), this.fields);
    if (valuesChanged || fieldsChanged) {
      const wasDirty = this._dirty;
      this._draft = this._snapshot(this.values ?? {});
      this._touched = new Set();
      this._submitted = false;
      this._dirty = false;
      if (wasDirty) emit(this, 'dbp-entity-form:dirty-change', {dirty: false});
    }
  }

  /** The title for this form: "New {0}" in new mode, otherwise "Edit {0}". */
  get heading() {
    return this.mode === 'new' ? i18n.getMessage('New {0}', [this.entity]) : i18n.getMessage('Edit {0}', [this.entity]);
  }

  /** True when the draft differs from the saved values. */
  get dirty() {
    return this._dirty;
  }

  // The payload for the given source, one key per field, cloned so callers cannot mutate the draft.
  _snapshot(source) {
    const fields = Array.isArray(this.fields) ? this.fields : [];
    const out = {};
    for (const field of fields) {
      const value = source[field.name];
      out[field.name] = value === undefined ? emptyValue(field) : JSON.parse(JSON.stringify(value));
    }
    return out;
  }

  _isDirty() {
    return !sameJson(this._snapshot(this._draft), this._snapshot(this.values ?? {}));
  }

  _setValue(name, value) {
    this._draft = {...this._draft, [name]: value};
    const dirty = this._isDirty();
    if (dirty !== this._dirty) {
      this._dirty = dirty;
      emit(this, 'dbp-entity-form:dirty-change', {dirty});
    }
  }

  _touch(name) {
    if (!this._touched.has(name)) this._touched = new Set([...this._touched, name]);
  }

  _errorFor(field) {
    if (!field.required || field.type === 'toggle') return '';
    return isBlank(field, this._draft[field.name]) ? i18n.getMessage('{0} is required', [field.label]) : '';
  }

  // Every failing field, in field order.
  _errors() {
    const fields = Array.isArray(this.fields) ? this.fields : [];
    return fields.flatMap((field) => {
      const message = this._errorFor(field);
      return message ? [{name: field.name, message}] : [];
    });
  }

  _showErrors() {
    return this.submitted || this._submitted;
  }

  // The error shown on a field: only after a submit attempt or once the field was touched.
  _visibleError(field) {
    const message = this._errorFor(field);
    return message && (this._showErrors() || this._touched.has(field.name)) ? message : '';
  }

  _focusField(name) {
    const el = this.renderRoot.querySelector(`[data-field="${CSS.escape(name)}"]`);
    if (!el) return;
    // A composite field (cascade, tags) focuses the level or input that is invalid, else its first control.
    const target = el.matches('input, select, textarea')
      ? el
      : findControl(el.shadowRoot ?? el, '[aria-invalid="true"]') ?? findControl(el.shadowRoot ?? el);
    target?.focus();
  }

  /** Validates the draft: focuses the error summary when a field is missing, else emits save. No-op while saving. */
  submit() {
    if (this.saving) return;
    this._submitted = true;
    if (this._errors().length > 0) {
      // Move focus to the error summary so a screen reader announces what is wrong.
      this.updateComplete.then(() => this.renderRoot.querySelector('.summary')?.focus());
      return;
    }
    emit(this, 'dbp-entity-form:save', {values: this._snapshot(this._draft)});
  }

  /** Emits cancel; the host closes or resets the form. */
  cancel() {
    emit(this, 'dbp-entity-form:cancel', {});
  }

  _onSubmit(event) {
    event.preventDefault();
    this.submit();
  }

  // Enter in a single-line field submits in both layouts (the native submit only fires for a form
  // with a submit button). Checkboxes, buttons and the tag input (a combobox, Enter adds a tag) keep their own Enter.
  _onKeydown(event) {
    if (event.key !== 'Enter') return;
    const target = event.composedPath()[0];
    if (target?.tagName !== 'INPUT') return;
    if (['checkbox', 'button'].includes(target.type) || target.getAttribute('role') === 'combobox') return;
    event.preventDefault();
    this.submit();
  }

  _renderField(field) {
    const name = field.name;
    const value = this._draft[name] ?? emptyValue(field);
    const error = this._visibleError(field);
    const span = field.span === 2 ? 'span-2' : '';
    switch (field.type) {
      case 'select':
        return html`<x-2350307-dashboar-dashboard-boilerplate-select-field
          class=${span}
          data-field=${name}
          name=${name}
          label=${field.label}
          placeholder=${i18n.getMessage('Choose…')}
          .options=${normalizeOptions(field.options)}
          .value=${String(value)}
          ?required=${field.required}
          hint=${field.hint ?? ''}
          error=${error}
          @focusout=${() => this._touch(name)}
          @dbp-select-field:change=${(event) => {
            this._touch(name);
            this._setValue(name, event.detail.value);
          }}
        ></x-2350307-dashboar-dashboard-boilerplate-select-field>`;
      case 'cascade':
        return html`<div class=${span} data-field=${name}>
          <x-2350307-dashboar-dashboard-boilerplate-cascade-select
            .levels=${field.levels ?? []}
            .tree=${field.tree ?? {}}
            .value=${Array.isArray(value) ? value : []}
            hint=${field.hint ?? ''}
            ?required=${field.required}
            error=${error}
            @focusout=${() => this._touch(name)}
            @dbp-cascade-select:change=${(event) => {
              this._touch(name);
              this._setValue(name, event.detail.value);
            }}
          ></x-2350307-dashboar-dashboard-boilerplate-cascade-select>
        </div>`;
      case 'tags':
        return html`<x-2350307-dashboar-dashboard-boilerplate-tag-input
          class=${span}
          data-field=${name}
          label=${field.label}
          placeholder=${field.placeholder ?? ''}
          .value=${Array.isArray(value) ? value : []}
          .suggestions=${Array.isArray(field.suggestions) ? field.suggestions : []}
          hint=${field.hint ?? ''}
          ?required=${field.required}
          error=${error}
          @focusout=${() => this._touch(name)}
          @dbp-tag-input:change=${(event) => {
            this._touch(name);
            this._setValue(name, event.detail.value);
          }}
        ></x-2350307-dashboar-dashboard-boilerplate-tag-input>`;
      case 'toggle': {
        const hintId = `hint-${name}`;
        return html`<div class="toggle ${span}">
          <label class="toggle-row">
            <span class="toggle-label">${field.label}</span>
            <input
              type="checkbox"
              role="switch"
              class="aiux-toggle ${FOCUS_RING}"
              data-field=${name}
              .checked=${value === true}
              aria-checked=${value === true ? 'true' : 'false'}
              aria-describedby=${field.hint ? hintId : nothing}
              @focusout=${() => this._touch(name)}
              @change=${(event) => this._setValue(name, event.target.checked)}
            />
          </label>
          ${field.hint ? html`<p id=${hintId} class="hint">${field.hint}</p>` : nothing}
        </div>`;
      }
      default: {
        const multiline = field.type === 'textarea' || field.type === 'code';
        return html`<x-2350307-dashboar-dashboard-boilerplate-text-field
          class=${span}
          data-field=${name}
          name=${name}
          label=${field.label}
          .value=${String(value)}
          ?multiline=${multiline}
          ?mono=${field.type === 'code'}
          ?required=${field.required}
          hint=${field.hint ?? ''}
          error=${error}
          @dbp-text-field:input=${(event) => this._setValue(name, event.detail.value)}
          @focusout=${() => this._touch(name)}
        ></x-2350307-dashboar-dashboard-boilerplate-text-field>`;
      }
    }
  }

  _renderSummary(errors) {
    const count = errors.length;
    const text =
      count === 1
        ? i18n.getMessage('1 field needs attention before you can save.')
        : i18n.getMessage('{0} fields need attention before you can save.', [formatValue(count, 'integer')]);
    return html`<div class="summary" role="alert" tabindex="-1">
      ${icon({name: 'triangle-exclamation', size: 'sm'})}
      <div class="min-w-0">
        <p>${text}</p>
        <ul>
          ${errors.map(
            (error) => html`<li>
              <button type="button" class="summary-link ${FOCUS_RING}" @click=${() => this._focusField(error.name)}>
                ${error.message}
              </button>
            </li>`
          )}
        </ul>
      </div>
    </div>`;
  }

  _renderFoot() {
    const saving = this.saving;
    return html`<div class="foot">
      <span class="dirty ${this._dirty ? 'is-dirty' : ''}" role="status">
        <span class="dirty-dot" aria-hidden="true" ?hidden=${!this._dirty}></span>
        ${this._dirty ? i18n.getMessage('Unsaved changes') : nothing}
      </span>
      <button type="button" class="aiux-btn ${FOCUS_RING}" @click=${() => this.cancel()}>${i18n.getMessage('Cancel')}</button>
      <button
        type="submit"
        class="aiux-btn aiux-btn-primary ${FOCUS_RING}"
        aria-disabled=${saving ? 'true' : 'false'}
        aria-busy=${saving ? 'true' : 'false'}
      >
        ${saving ? html`<span class="spin" aria-hidden="true">${icon({name: 'arrow-clockwise', size: 'sm'})}</span>` : nothing}
        <span>${saving ? i18n.getMessage('Saving…') : i18n.getMessage('Save {0}', [this.entity])}</span>
      </button>
    </div>`;
  }

  render() {
    const fields = Array.isArray(this.fields) ? this.fields : [];
    const errors = this._showErrors() ? this._errors() : [];
    const title = this.heading;
    const blocks = groupFields(fields);
    return html`<div class="root"><form
      class="ef"
      novalidate
      aria-labelledby=${this.hideHeading ? nothing : 'ef-title'}
      aria-label=${this.hideHeading ? title : nothing}
      @submit=${this._onSubmit}
      @keydown=${this._onKeydown}
    >
      <div class="head">
        ${this.hideHeading ? nothing : html`<h2 id="ef-title" class="title">${title}</h2>`}
        <p class="caption">${i18n.getMessage('Fields marked * are required. Changes apply only when you save.')}</p>
      </div>
      ${errors.length > 0 ? this._renderSummary(errors) : nothing}
      <div class="grid">
        ${blocks.map((block) =>
          block.group
            ? html`<fieldset class="group">
                <legend>${block.group}</legend>
                ${block.fields.map((field) => this._renderField(field))}
              </fieldset>`
            : block.fields.map((field) => this._renderField(field))
        )}
      </div>
      ${this.externalActions ? nothing : this._renderFoot()}
      <span class="sr-only" role="status">${this.saving ? i18n.getMessage('Saving {0}…', [this.entity]) : nothing}</span>
    </form></div>`;
  }
}
