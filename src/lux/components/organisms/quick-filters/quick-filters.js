import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../../atoms/toggle-pill/toggle-pill.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

const PILL = 'x-2350307-dashboar-dashboard-boilerplate-toggle-pill';

/**
 * A few named segments of the same data as chips in one row. Single-select
 * chips form a radio group (one checked; arrow keys move and select, Home and
 * End jump to the ends). `multiple` makes independent toggle chips. The row
 * scrolls sideways on narrow screens and never wraps.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-quick-filters')
export default class QuickFilters extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Chips as {value, label, count?} objects')})
  options = [];

  @property({type: String, description: i18n.getMessage('Checked value (single) or the values pressed (multiple, as an array)')})
  value = '';

  @property({type: Boolean, description: i18n.getMessage('Independent toggle chips instead of one radio choice')})
  multiple = false;

  @property({type: String, description: i18n.getMessage('Visible label before the chips; also names the group')})
  label = '';

  @property({type: String, attribute: 'shown-text', description: i18n.getMessage('Number of rows shown; with total, shows "{0} of {1} shown"')})
  shownText = '';

  @property({type: Number, description: i18n.getMessage('Total number of rows, used with shown-text')})
  total = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
  `;

  // Options as a list; invalid input renders nothing.
  _options() {
    return Array.isArray(this.options) ? this.options : [];
  }

  // Multiple values arrive as an array, or as a JSON array string from an attribute.
  _selected() {
    let value = this.value;
    if (typeof value === 'string' && value.startsWith('[')) {
      try {
        value = JSON.parse(value);
      } catch {
        value = [];
      }
    }
    if (this.multiple) return Array.isArray(value) ? value : value ? [value] : [];
    return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
  }

  _pressed(option) {
    const selected = this._selected();
    return this.multiple ? selected.includes(option.value) : selected === option.value;
  }

  _pill(index) {
    return this.renderRoot.querySelectorAll(PILL)[index];
  }

  // The checked chip (or the first when none is) is the single tab stop of a radio group.
  _tabStopIndex() {
    const options = this._options();
    const checked = options.findIndex((option) => this._pressed(option));
    return checked === -1 ? 0 : checked;
  }

  // Keeps the checked chip inside the scrolling row. Moves the row's scrollLeft only (never scrollIntoView, which would
  // scroll the page). The screen-space delta works in both directions, so RTL needs no branch.
  revealCheckedChip() {
    if (this.multiple) return;
    const index = this._options().findIndex((option) => this._pressed(option));
    const row = this.renderRoot.querySelector('.row');
    const pill = index === -1 ? null : this._pill(index);
    if (!row || !pill) return;
    const rowBox = row.getBoundingClientRect();
    const pillBox = pill.getBoundingClientRect();
    if (pillBox.left < rowBox.left) row.scrollLeft -= rowBox.left - pillBox.left;
    else if (pillBox.right > rowBox.right) row.scrollLeft += pillBox.right - rowBox.right;
  }

  updated(changed) {
    // On first render and when the value changes. Wait a frame: the chips take their final width after this render.
    if (changed.has('value') || !this._revealedOnce) {
      const first = !this._revealedOnce;
      this._revealedOnce = true;
      requestAnimationFrame(() => this.revealCheckedChip());
      // Chip widths change when the font loads, after the first reveal measured them; reveal again once it has.
      if (first) document.fonts?.ready.then(() => this.revealCheckedChip());
    }
  }

  _toggle(option, pressed) {
    if (this.multiple) {
      const selected = this._selected();
      const next = pressed ? [...selected, option.value] : selected.filter((item) => item !== option.value);
      this.value = next;
      emit(this, 'dbp-quick-filters:change', {value: next});
      return;
    }
    this._choose(option.value);
  }

  _choose(value) {
    if (value === this._selected()) return;
    this.value = value;
    emit(this, 'dbp-quick-filters:change', {value});
  }

  async _onKeydown(event) {
    if (this.multiple) return;
    const options = this._options();
    if (options.length === 0) return;
    const current = Math.max(0, options.findIndex((option) => this._pressed(option)));
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % options.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + options.length) % options.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = options.length - 1;
    if (next === null) return;
    event.preventDefault();
    this._choose(options[next].value);
    await this.updateComplete;
    this._pill(next)?.focus();
  }

  render() {
    const options = this._options();
    const radio = !this.multiple;
    const groupLabel = this.label || i18n.getMessage('Quick filters');
    const stop = this._tabStopIndex();
    const hasStatus = this.shownText !== '' && this.total !== null && this.total !== undefined;
    return html`<div class="flex flex-col gap-1 min-w-0 max-w-full">
      ${this.label ? html`<span class="aiux-label min-w-0 max-w-full break-words" aria-hidden="true">${this.label}</span>` : nothing}
      <div
        class="row relative flex flex-nowrap items-center gap-2 overflow-x-auto max-w-full p-1"
        role=${radio ? 'radiogroup' : 'group'}
        aria-label=${groupLabel}
        @keydown=${this._onKeydown}
      >
        ${options.map(
          (option, index) => html`<x-2350307-dashboar-dashboard-boilerplate-toggle-pill
            class="shrink-0 max-w-[16rem]"
            label=${option.label ?? option.value}
            value=${option.value}
            role-mode=${radio ? 'radio' : 'toggle'}
            .tabStop=${!radio || index === stop}
            .count=${option.count ?? null}
            ?pressed=${this._pressed(option)}
            @dbp-toggle-pill:toggle=${(event) => {
              event.stopPropagation();
              this._toggle(option, event.detail.pressed);
            }}
          ></x-2350307-dashboar-dashboard-boilerplate-toggle-pill>`
        )}
      </div>
      ${hasStatus
        ? html`<p role="status" class="text-xs text-text-secondary break-words">${i18n.getMessage('{0} of {1} shown', [this.shownText, formatValue(this.total, 'integer')])}</p>`
        : nothing}
    </div>`;
  }
}
