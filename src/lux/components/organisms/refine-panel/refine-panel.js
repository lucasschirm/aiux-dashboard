import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../../atoms/toggle-pill/toggle-pill.js';
import '../../molecules/segmented-control/segmented-control.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for each control. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const GROUP_TYPES = ['checkbox', 'pills', 'segmented'];

const groupType = (group) => (GROUP_TYPES.includes(group?.type) ? group.type : 'checkbox');

const optionsOf = (group) => (Array.isArray(group?.options) ? group.options : []);

// The segmented value that is pressed: the matching option, or the first option when none matches.
function segmentedValue(group) {
  const options = optionsOf(group);
  if (options.some((option) => option.value === group.value)) return group.value;
  return options[0]?.value ?? '';
}

/**
 * Facet panel: fieldsets of checkbox rows with counts, toggle pills or a
 * segmented control. Changes stay in a draft until "Show n results" is pressed,
 * which emits apply. Reset empties the draft. The host owns the applied values
 * through `groups`; the draft is rebuilt whenever `groups` changes. Designed as
 * the content of an overlay-panel (drawer or bottom sheet), which supplies the
 * heading and close button.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-refine-panel')
export default class RefinePanel extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Facet groups: id, legend, type (checkbox, pills or segmented), options and value')})
  groups = [];

  @property({type: Number, attribute: 'result-count', description: i18n.getMessage('Matching results for the draft; empty shows Show results')})
  resultCount = null;

  // Draft values keyed by group id: an array for checkbox and pills groups, a string for segmented.
  @state() _draft = {};

  // The groups content the draft was last built from; a rebuild happens only when it changes.
  _sourceKey = null;

  static styles = css`
    /* Inside overlay-panel the host fills the body's remaining height and bleeds to the body edges
       through its negative margins, so nothing overflows. Standalone, all of this is inert and the
       panel sizes to its content. --dbp-overlay-pad is set by overlay-panel (0 when standalone). */
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-width: 0;
      min-height: 0;
      --dbp-overlay-item-shrink: 1;
      --_inset: var(--dbp-overlay-pad, 0px);
      margin-inline: calc(-1 * var(--dbp-overlay-pad, 0px));
      margin-bottom: calc(-1 * var(--dbp-overlay-pad, 0px));
    }
    .panel {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      min-height: 0;
      min-width: 0;
    }
    /* Inside an overlay the groups scroll and the action bar below sits clear of them; the ring
       inset keeps focus rings from being clipped by that scroll container. Standalone nothing
       scrolls or clips, so the region adds no inset. */
    .region {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      gap: 16px;
      min-height: 0;
      min-width: 0;
      overflow: var(--dbp-overlay-region-overflow, visible);
      overscroll-behavior: contain;
      /* Focus scrolling keeps the focused control clear of the action bar below. */
      scroll-padding-block: 8px;
      padding: var(--dbp-overlay-region-ring, 0px) var(--_inset) 28px;
    }
    fieldset {
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    .legend {
      display: block;
      margin-bottom: 6px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .checks,
    .pills {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .pills {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 8px;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 28px;
      min-width: 0;
      font-size: 13px;
      color: var(--color-base-content);
    }
    .check-label {
      min-width: 0;
      flex: 1;
      overflow-wrap: anywhere;
    }
    .count {
      margin-inline-start: auto;
      font-size: 12px;
      color: var(--color-text-tertiary);
    }
    .empty {
      margin: 0;
      font-size: 13px;
      color: var(--color-text-tertiary);
    }
    .foot {
      display: flex;
      flex-shrink: 0;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
      padding: 12px var(--_inset);
      background: var(--color-base-100);
      border-top: 1px solid var(--color-border-subtle);
    }
    .reset {
      flex: 1 1 6rem;
      min-height: 24px;
      min-width: 24px;
    }
    .apply {
      flex: 2 1 8rem;
      min-width: 0;
    }
    /* Touch targets follow the viewport, not the component (see the note in the spec). */
    @media (max-width: 39.99rem) {
      .check,
      .reset,
      .apply {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      :focus-visible {
        outline-color: Highlight;
      }
      /* A checked row uses the persistent-selection system colours, not Highlight. Its count and
         label share one colour, and the checkbox uses system colours too, since it opts out with the row. */
      .check:has(input:checked) {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
      }
      .check:has(input:checked) .check-label,
      .check:has(input:checked) .count {
        color: SelectedItemText;
      }
      .check:has(input:checked) input {
        forced-color-adjust: none;
        background: Canvas;
        border: 1px solid SelectedItemText;
        accent-color: SelectedItemText;
        color: SelectedItemText;
      }
    }
  `;

  willUpdate() {
    const sourceKey = JSON.stringify(this.groups);
    // Rebuild only when the groups content changes; an equal array from the host keeps the user's edits.
    if (sourceKey !== this._sourceKey) {
      this._sourceKey = sourceKey;
      this._draft = this._valuesOf(false);
    }
  }

  _groupList() {
    return Array.isArray(this.groups) ? this.groups.filter((group) => group && group.id) : [];
  }

  // Values for every group: the current `groups` values, or empty values for a reset.
  _valuesOf(empty) {
    const values = {};
    for (const group of this._groupList()) {
      if (groupType(group) === 'segmented') {
        values[group.id] = empty ? (optionsOf(group)[0]?.value ?? '') : segmentedValue(group);
      } else {
        values[group.id] = empty || !Array.isArray(group.value) ? [] : group.value.map(String);
      }
    }
    return values;
  }

  _emitDraft() {
    emit(this, 'dbp-refine-panel:draft-change', {values: {...this._draft}});
  }

  _setValue(id, value) {
    this._draft = {...this._draft, [id]: value};
    this._emitDraft();
  }

  _toggleValue(id, value, on) {
    const current = Array.isArray(this._draft[id]) ? this._draft[id] : [];
    const next = on ? [...current.filter((item) => item !== value), value] : current.filter((item) => item !== value);
    this._setValue(id, next);
  }

  _apply() {
    emit(this, 'dbp-refine-panel:apply', {values: {...this._draft}});
  }

  _reset() {
    this._draft = this._valuesOf(true);
    emit(this, 'dbp-refine-panel:reset', {});
    this._emitDraft();
  }

  _applyLabel() {
    const count = this.resultCount;
    if (typeof count !== 'number' || !Number.isFinite(count)) return i18n.getMessage('Show results');
    if (count === 1) return i18n.getMessage('Show 1 result');
    return i18n.getMessage('Show {0} results', [formatValue(count, 'integer')]);
  }

  _checkGroup(group, selected) {
    return html`<div class="checks">
      ${optionsOf(group).map(
        (option) => html`<label class="check">
          <input
            type="checkbox"
            class="aiux-checkbox ${FOCUS_RING}"
            .checked=${selected.includes(option.value)}
            @change=${(event) => this._toggleValue(group.id, option.value, event.target.checked)}
          />
          <span class="check-label">${option.label}</span>
          ${typeof option.count === 'number'
            ? html`<span class="count">${formatValue(option.count, 'integer')}</span>`
            : nothing}
        </label>`
      )}
    </div>`;
  }

  _pillGroup(group, selected) {
    return html`<div class="pills">
      ${optionsOf(group).map(
        (option) => html`<x-2350307-dashboar-dashboard-boilerplate-toggle-pill
          label=${option.label}
          value=${option.value}
          .count=${typeof option.count === 'number' ? option.count : null}
          .pressed=${selected.includes(option.value)}
          @dbp-toggle-pill:toggle=${(event) => this._toggleValue(group.id, event.detail.value, event.detail.pressed)}
        ></x-2350307-dashboar-dashboard-boilerplate-toggle-pill>`
      )}
    </div>`;
  }

  _group(group) {
    const type = groupType(group);
    const options = optionsOf(group);
    const draft = this._draft[group.id];
    let body;
    if (options.length === 0) {
      body = html`<p class="empty">${i18n.getMessage('No options')}</p>`;
    } else if (type === 'segmented') {
      body = html`<x-2350307-dashboar-dashboard-boilerplate-segmented-control
        label=""
        stretch
        .options=${options}
        .value=${typeof draft === 'string' ? draft : segmentedValue(group)}
        @dbp-segmented-control:change=${(event) => this._setValue(group.id, event.detail.value)}
      ></x-2350307-dashboar-dashboard-boilerplate-segmented-control>`;
    } else {
      const selected = Array.isArray(draft) ? draft : [];
      body = type === 'pills' ? this._pillGroup(group, selected) : this._checkGroup(group, selected);
    }
    return html`<fieldset>
      <legend class="legend">${group.legend}</legend>
      ${body}
    </fieldset>`;
  }

  render() {
    const groups = this._groupList();
    return html`
      <div class="panel">
        <div class="region">${groups.map((group) => this._group(group))}</div>
        <div class="foot">
          <button type="button" class="reset aiux-btn aiux-btn-sm ${FOCUS_RING}" @click=${this._reset}>
            ${i18n.getMessage('Reset')}
          </button>
          <button type="button" class="apply aiux-btn aiux-btn-sm aiux-btn-primary ${FOCUS_RING}" @click=${this._apply}>
            ${this._applyLabel()}
          </button>
        </div>
      </div>
    `;
  }
}
