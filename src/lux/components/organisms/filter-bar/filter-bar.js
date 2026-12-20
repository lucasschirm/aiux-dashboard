import {html, css, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-date-range-picker';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../molecules/select-field/select-field.js';
import '../../atoms/icon-button/icon-button.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

const EMPTY_RANGE = {start: '', end: '', dynamicTimeRange: ''};

/**
 * Page-level filter bar: a date range picker, select filters, an optional compare
 * toggle and an optional refresh button. Every change applies at once and is
 * reported as `change`. Below 40rem the selects and toggle collapse into one
 * Filters (n) button that asks the page to open the full filter panel.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-filter-bar')
export default class FilterBar extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Applied date range {start, end, dynamicTimeRange}')})
  range = {...EMPTY_RANGE};

  @property({type: Array, description: i18n.getMessage('Date range presets, as the date range picker takes them')})
  presets = [];

  @property({type: Array, description: i18n.getMessage('Select filters as {id, label, options, value} objects')})
  selects = [];

  @property({type: Boolean, description: i18n.getMessage('Shows a compare toggle with this state; absent hides it')})
  compare = null;

  @property({type: String, attribute: 'compare-label', description: i18n.getMessage('Label of the compare toggle')})
  compareLabel = '';

  @property({type: String, description: i18n.getMessage('Status text announced after a change')})
  status = '';

  @property({type: String, attribute: 'refresh-label', description: i18n.getMessage('Accessible name of the refresh button; empty hides it')})
  refreshLabel = '';

  @property({type: Number, attribute: 'applied-count', description: i18n.getMessage('Number of applied filters, shown on the Filters button')})
  appliedCount = 0;

  // The host owns the filter panel: it sets this when the panel opens or closes, and the Filters button reports it as aria-expanded.
  @property({type: Boolean, attribute: 'filters-expanded', description: i18n.getMessage('Whether the full filter panel is open; the host sets it and the Filters button shows it as aria-expanded')})
  filtersExpanded = false;

  // A click emits the requested state; the switch shows the host's `compare` again until the host sets it.
  @state() _compareChecked = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* The container is the inner root so the @min-[40rem] variants below can query it. The fallback keeps the host
       from collapsing in a shrink-to-fit parent. */
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
    }
    /* 44px targets below the 40rem viewport breakpoint; the device sets them, not the bar's container width. */
    @media (max-width: 39.99rem) {
      .target {
        min-height: 44px;
      }
    }
    /* Focus rings: outline-style must be set explicitly inside shadow roots. */
    .fb-switch:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .fb-focus:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    @media (forced-colors: active) {
      .fb-button {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  willUpdate(changed) {
    // A new host value replaces the state the user set locally.
    if (changed.has('compare')) this._compareChecked = null;
  }

  _selects() {
    return Array.isArray(this.selects) ? this.selects : [];
  }

  _onRange(range) {
    this.range = {...EMPTY_RANGE, ...range};
    emit(this, 'dbp-filter-bar:change', {range: this.range});
  }

  _onSelect(id, value) {
    this.selects = this._selects().map((select) => (select.id === id ? {...select, value} : select));
    emit(this, 'dbp-filter-bar:change', {id, value});
  }

  _onCompare(event) {
    this._compareChecked = event.target.checked;
    emit(this, 'dbp-filter-bar:change', {compare: event.target.checked});
    this._compareChecked = null;
  }

  _compareState() {
    return this._compareChecked ?? this.compare ?? false;
  }

  render() {
    const range = {...EMPTY_RANGE, ...(this.range ?? {})};
    const selects = this._selects();
    const hasCompare = this.compare !== null && this.compare !== undefined;
    return html`<div class="root flex flex-col gap-2 min-w-0 max-w-full">
      <div class="flex flex-wrap items-end gap-3 min-w-0 max-w-full">
        <div class="min-w-0 max-w-full">
          <aiux-date-range-picker
            default-label=${i18n.getMessage('Date range')}
            .dateRangePresets=${Array.isArray(this.presets) ? this.presets : []}
            .start=${range.start}
            .end=${range.end}
            .dynamicTimeRange=${range.dynamicTimeRange}
            @date-filter-apply=${(event) => this._onRange(event.detail)}
            @date-filter-clear=${() => this._onRange(EMPTY_RANGE)}
          ></aiux-date-range-picker>
        </div>
        <div class="hidden @min-[40rem]:flex flex-wrap items-end gap-3 min-w-0 max-w-full">
          ${selects.map(
            (select) => html`<div class="min-w-0 max-w-full w-44">
              <x-2350307-dashboar-dashboard-boilerplate-select-field
                label=${select.label}
                name=${select.id}
                size="sm"
                .options=${select.options ?? []}
                .value=${select.value ?? ''}
                @dbp-select-field:change=${(event) => this._onSelect(select.id, event.detail.value)}
              ></x-2350307-dashboar-dashboard-boilerplate-select-field>
            </div>`
          )}
          ${hasCompare
            ? html`<label class="flex items-center gap-2 min-w-0 max-w-full text-sm">
                <input
                  type="checkbox"
                  role="switch"
                  class="fb-switch aiux-toggle shrink-0"
                  aria-checked=${this._compareState() ? 'true' : 'false'}
                  .checked=${live(this._compareState())}
                  @change=${this._onCompare}
                />
                <span class="break-words min-w-0">${this.compareLabel || i18n.getMessage('Compare to previous period')}</span>
              </label>`
            : nothing}
        </div>
        ${selects.length > 0 || hasCompare
          ? html`<button
              type="button"
              class="fb-focus fb-button target aiux-btn aiux-btn-sm @min-[40rem]:hidden shrink-0"
              aria-expanded=${this.filtersExpanded ? 'true' : 'false'}
              @click=${() => emit(this, 'dbp-filter-bar:open-filters', {})}
            >
              ${icon({name: 'filter', size: 'sm'})}
              ${i18n.getMessage('Filters ({0})', [formatValue(this.appliedCount, 'integer')])}
            </button>`
          : nothing}
        ${this.refreshLabel
          ? html`<x-2350307-dashboar-dashboard-boilerplate-icon-button
              icon="arrow-clockwise"
              label=${this.refreshLabel}
              variant="ghost"
              size="sm"
              @dbp-icon-button:click=${() => emit(this, 'dbp-filter-bar:refresh', {})}
            ></x-2350307-dashboar-dashboard-boilerplate-icon-button>`
          : nothing}
      </div>
      <p role="status" class="text-xs text-text-secondary break-words min-w-0">${this.status}</p>
    </div>`;
  }
}
