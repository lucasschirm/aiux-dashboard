import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../../atoms/removable-pill/removable-pill.js';
import {emit} from '../../shared/events.js';

const PILL = 'x-2350307-dashboar-dashboard-boilerplate-removable-pill';

// Focus ring for the clear button. The platform sheet's shadow-root fallback has no
// --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Applied filters as removable pills in one group, with a Clear all link.
 * Removing a pill emits `remove`; the host drops it from `filters`. Focus then
 * moves to the next pill, else the previous one, else Clear all, else the group.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-applied-filters')
export default class AppliedFilters extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Applied filters as {id, label, locked?} objects')})
  filters = [];

  @property({type: String, description: i18n.getMessage('Accessible name of the group; empty means "Applied filters, {0} applied"')})
  label = '';

  @property({type: String, attribute: 'empty-text', description: i18n.getMessage('Text shown when no filter is applied; empty shows nothing')})
  emptyText = '';

  // Where focus should go once the host has removed a pill: the removed index and the count before.
  _pendingRemove = null;

  _pendingClear = false;

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    .clear:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Touch target: 44px tall below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      .clear {
        min-height: 44px;
      }
    }
  `;

  _filters() {
    return Array.isArray(this.filters) ? this.filters : [];
  }

  // Only removable pills are focus targets; a locked pill has no remove button, so focus falls through to Clear all.
  _pill(index) {
    const pill = this.renderRoot.querySelectorAll(PILL)[index];
    return pill?.locked ? undefined : pill;
  }

  _onRemove(id, index) {
    this._pendingRemove = {index, count: this._filters().length};
    emit(this, 'dbp-applied-filters:remove', {id});
  }

  _onClear() {
    this._pendingClear = true;
    emit(this, 'dbp-applied-filters:clear', {});
  }

  updated() {
    const filters = this._filters();
    if (this._pendingRemove && filters.length < this._pendingRemove.count) {
      const {index} = this._pendingRemove;
      this._pendingRemove = null;
      // Candidate order: next pill, previous pill, Clear all, then the group.
      const later = filters.slice(index).map((_, offset) => this._pill(index + offset));
      const earlier = filters.slice(0, index).map((_, offset) => this._pill(index - 1 - offset));
      const clear = this.renderRoot.querySelector('.clear');
      const target = [...later, ...earlier].find(Boolean) ?? clear;
      (target ?? this.renderRoot.querySelector('[role="group"]'))?.focus();
    } else if (this._pendingClear && filters.length === 0) {
      this._pendingClear = false;
      this.renderRoot.querySelector('[role="group"]')?.focus();
    }
  }

  render() {
    const filters = this._filters();
    const groupName = this.label || i18n.getMessage('Applied filters, {0} applied', [filters.length]);
    return html`<div class="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
      <div role="group" tabindex="-1" aria-label=${groupName} class="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
        ${repeat(
          filters,
          (filter) => filter.id,
          (filter, index) => html`<x-2350307-dashboar-dashboard-boilerplate-removable-pill
            class="max-w-full"
            label=${filter.label}
            value=${filter.id}
            ?locked=${Boolean(filter.locked)}
            @dbp-removable-pill:remove=${(event) => {
              event.stopPropagation();
              this._onRemove(event.detail.value, index);
            }}
          ></x-2350307-dashboar-dashboard-boilerplate-removable-pill>`
        )}
        ${filters.length === 0
          ? this.emptyText
            ? html`<p class="text-sm text-text-secondary break-words min-w-0">${this.emptyText}</p>`
            : nothing
          : html`<button type="button" class="clear aiux-btn aiux-btn-ghost aiux-btn-xs ${FOCUS_RING} max-[39.99rem]:min-h-11" @click=${this._onClear}>
              ${i18n.getMessage('Clear all')}
            </button>`}
      </div>
    </div>`;
  }
}
