import {css, html, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import {safeHref} from '../../shared/url.js';
import '../../molecules/page-header/page-header.js';
import '../../molecules/pagination/pagination.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/segmented-control/segmented-control.js';
import '../../molecules/view-state/view-state.js';
import '../../organisms/applied-filters/applied-filters.js';
import '../../organisms/data-table/data-table.js';
import '../../organisms/filter-form/filter-form.js';
import '../../organisms/saved-views-menu/saved-views-menu.js';

/**
 * Data for the Records template (one `data` object from the page).
 *
 * @typedef {Object} RecordsData
 * @property {string} eyebrow Small label above the heading, for example "Explore".
 * @property {string} heading Page heading.
 * @property {string} lead Summary paragraph under the heading.
 * @property {boolean} live Shows the Live status badge.
 * @property {{id: string, name: string, scope: string}[]} views Saved views.
 * @property {string} viewId Id of the current saved view; empty means Custom (unsaved).
 * @property {{id: string, label: string, type: string, placeholder?: string, options?: {value: string, label: string}[]}[]} fields Filter fields.
 * @property {Object<string, string>} applied Applied filter values keyed by field id.
 * @property {Object<string, string>|null} draft Draft filter values; null when the draft equals applied.
 * @property {{id: string, label: string}[]} chips Applied filters as removable chips.
 * @property {number|null} resultCount Result count for the sheet's Show results button.
 * @property {string} searchField Field id used as the search box below 40rem.
 * @property {boolean} sheetOpen Opens the mobile filter sheet on first render only; the sheet closes itself.
 * @property {'table'|'compact'|'cards'} density Density. A new value from the page replaces the local choice. Below 40rem the table always shows.
 * @property {{state: string, stateMessage: string, countText: string, caption: string,
 *   columns: Object[], rows: Object[], mobileList: Object}} results
 *   Results section. `state` is ready, loading, empty or error; a non-ready state replaces the rows.
 *   Empty with applied chips shows "No conversations match these filters" and a Clear filters action.
 * @property {{page: number, pageCount: number, pageSize: number}} pagination Pagination state. A new `pageSize` from the page replaces the local choice.
 *
 * Events: dbp-records:apply {values, source} (source 'search' from the debounced search box, 'apply' otherwise),
 * dbp-records:view-select {id}, dbp-records:view-save {},
 * dbp-records:page-change {page, pageSize}, dbp-records:density-change {density},
 * dbp-records:draft-change {draft}. `draft` is the filter draft as the user types, chooses or closes
 * the sheet (the values Show results would apply); the page uses it to set `resultCount`.
 */

// Records board density options: table, compact rows and cards. The control shows at 40rem and up.
const DENSITIES = [
  {value: 'table', icon: 'table'},
  {value: 'compact', icon: 'list'},
  {value: 'cards', icon: 'grid'}
];

const DENSITY_LABEL = {
  table: () => i18n.getMessage('Table'),
  compact: () => i18n.getMessage('Compact'),
  cards: () => i18n.getMessage('Cards')
};

// User and agents on one card line. A blank part is left out, so no separator dangles.
function cardMeta(row) {
  const parts = [row.user, row.agents].map((value) => (value ? String(value) : '')).filter(Boolean);
  if (parts.length === 2) return i18n.getMessage('{0} · {1}', parts);
  return parts[0] ?? '';
}

const TONE_BADGE = {
  info: 'aiux-badge-info',
  success: 'aiux-badge-success',
  error: 'aiux-badge-error',
  warning: 'aiux-badge-warning',
  neutral: 'aiux-badge-neutral'
};

/**
 * Records page: header with saved views, the draft-and-apply filter form, applied
 * filter chips, the results (table, compact table or cards) and pagination. Owns the
 * density, the mobile filter sheet, the current saved view and the draft density.
 * It re-emits the organism events as dbp-records:* events; the page owns the data.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-records-template')
export default class RecordsTemplate extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Records page data: header, views, filters, results and pagination')})
  data = {};

  @state() _density = null;

  @state() _viewId = null;

  @state() _pageSize = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      background: var(--color-base-200);
      color: var(--color-text-primary);
    }
    /* The size container is an inner wrapper, so the host keeps its own layout box. */
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    .page {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 24px;
      min-width: 0;
      box-sizing: border-box;
      background: var(--color-base-200);
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
    }
    .chips {
      display: flex;
      flex: 1 1 280px;
      min-width: 0;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .count {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .density {
      display: none;
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      min-width: 0;
    }
    .head > x-2350307-dashboar-dashboard-boilerplate-page-header {
      flex: 1 1 420px;
      min-width: 0;
    }
    .views {
      display: flex;
      flex: none;
      max-width: 100%;
    }
    .table-wrap {
      min-width: 0;
    }
    .order {
      margin: 0;
      padding: 12px 16px 0;
      font-size: 12px;
      color: var(--color-text-secondary);
    }
    .cards {
      display: none;
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
      margin: 0;
      padding: 16px;
      list-style: none;
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      padding: 14px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
      background: var(--color-base-100);
      color: inherit;
      text-decoration: none;
    }
    .card:hover {
      border-color: var(--color-border-default);
    }
    .card:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .card-title {
      display: -webkit-box;
      overflow: hidden;
      font-size: 13px;
      font-weight: 600;
      line-height: 18px;
      overflow-wrap: anywhere;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .card-meta,
    .card-time {
      margin: 0;
      font-size: 12px;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .card-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .live {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    @container (min-width: 40rem) {
      .density {
        display: flex;
      }
      .results.cards-mode .table-wrap {
        display: none;
      }
      .cards {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .results.cards-mode .cards {
        display: grid;
      }
    }
    @container (min-width: 64rem) {
      .page {
        padding: 24px 32px;
      }
      .cards {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 39.99rem) {
      .page {
        padding: 16px;
      }
      .card {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .card {
        border-color: CanvasText;
      }
      .card:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _d() {
    return this.data ?? {};
  }

  _currentDensity() {
    return this._density ?? this._d().density ?? 'table';
  }

  _viewValue() {
    return this._viewId ?? this._d().viewId ?? '';
  }

  // A changed value from the page wins over the local choice: the local override is cleared
  // when the host value changes, so the page can reset the view, density or page size.
  willUpdate(changed) {
    if (changed.has('data')) {
      const previous = changed.get('data') ?? {};
      const next = this.data ?? {};
      if (previous.viewId !== next.viewId) this._viewId = null;
      if (previous.density !== next.density) this._density = null;
      if (previous.pagination?.pageSize !== next.pagination?.pageSize) this._pageSize = null;
    }
  }

  _currentPageSize() {
    return this._pageSize ?? this._d().pagination?.pageSize ?? 25;
  }

  _onViewSelect(event) {
    this._viewId = event.detail.id;
    emit(this, 'dbp-records:view-select', {id: event.detail.id});
  }

  _onViewSave() {
    emit(this, 'dbp-records:view-save', {});
  }

  // Applying filters leaves the saved view: the trigger then reads Custom (unsaved). The source is forwarded so the
  // page can tell the debounced search box from Apply.
  _onApply(event) {
    this._viewId = '';
    emit(this, 'dbp-records:apply', {values: event.detail.values, source: event.detail.source});
  }

  // Removing one chip applies the applied values with that filter emptied.
  _onRemoveChip(event) {
    const applied = this._d().applied ?? {};
    this._viewId = '';
    emit(this, 'dbp-records:apply', {values: {...applied, [event.detail.id]: ''}, source: 'apply'});
  }

  _onClearChips() {
    const applied = this._d().applied ?? {};
    const values = Object.fromEntries(Object.keys(applied).map((key) => [key, '']));
    this._viewId = '';
    emit(this, 'dbp-records:apply', {values, source: 'apply'});
  }

  // Re-emits the filter draft so the page can compute the live result count.
  _onDraftChange(event) {
    emit(this, 'dbp-records:draft-change', {draft: event.detail.values});
  }

  _onPage(event) {
    emit(this, 'dbp-records:page-change', {page: event.detail.page, pageSize: this._currentPageSize()});
  }

  // A new page size starts again at page 1.
  _onPageSize(event) {
    this._pageSize = event.detail.pageSize;
    emit(this, 'dbp-records:page-change', {page: 1, pageSize: event.detail.pageSize});
  }

  _onDensity(event) {
    this._density = event.detail.value;
    emit(this, 'dbp-records:density-change', {density: event.detail.value});
  }

  _renderHeader(d) {
    return html`
      <div class="head">
        <x-2350307-dashboar-dashboard-boilerplate-page-header
          eyebrow=${d.eyebrow ?? ''}
          heading=${d.heading ?? ''}
          lead=${d.lead ?? ''}
        >
          ${d.live
            ? html`<span slot="badges" class="aiux-badge aiux-badge-success aiux-badge-sm live"
                ><span class="aiux-status aiux-status-success" aria-hidden="true"></span>${i18n.getMessage('Live')}</span
              >`
            : nothing}
        </x-2350307-dashboar-dashboard-boilerplate-page-header>
        <div class="views">
          <x-2350307-dashboar-dashboard-boilerplate-saved-views-menu
            .views=${d.views ?? []}
            value=${this._viewValue()}
            @dbp-saved-views-menu:select=${(event) => this._onViewSelect(event)}
            @dbp-saved-views-menu:save=${() => this._onViewSave()}
          ></x-2350307-dashboar-dashboard-boilerplate-saved-views-menu>
        </div>
      </div>
    `;
  }

  _renderFilters(d) {
    return html`
      <x-2350307-dashboar-dashboard-boilerplate-filter-form
        .fields=${d.fields ?? []}
        .applied=${d.applied ?? {}}
        .draft=${d.draft ?? null}
        .resultCount=${d.resultCount ?? null}
        search-field=${d.searchField ?? ''}
        .openSheet=${!!this._d().sheetOpen}
        @dbp-filter-form:apply=${(event) => this._onApply(event)}
        @dbp-filter-form:draft-change=${(event) => this._onDraftChange(event)}
      ></x-2350307-dashboar-dashboard-boilerplate-filter-form>
    `;
  }

  // Cards show from 40rem; below that the table (as list rows) shows whatever the density.
  /* eslint-disable @servicenow/aiux-a11y/no-redundant-roles -- list-style none removes list semantics in Safari, so role="list" is kept */
  _renderCards(rows) {
    return html`
      <ul class="cards" role="list" aria-label=${i18n.getMessage('Conversation cards')}>
        ${rows.map(
          (row, index) => html`
            <li>
              <a class="card" href=${safeHref(row.href) || nothing} aria-labelledby="card-title-${index}">
                <span class="card-row">
                  <span class="aiux-badge aiux-badge-sm ${TONE_BADGE[row.stateTone] ?? 'aiux-badge-neutral'}">${row.stateLabel ?? ''}</span>
                  <span class="card-time">${formatValue(row.last, 'datetime')}</span>
                </span>
                <span class="card-title" id="card-title-${index}">${row.title ?? ''}</span>
                <span class="card-meta">${cardMeta(row)}</span>
              </a>
            </li>
          `
        )}
      </ul>
    `;
  }
  /* eslint-enable @servicenow/aiux-a11y/no-redundant-roles */

  _renderTable(results, rows, density) {
    return html`<x-2350307-dashboar-dashboard-boilerplate-data-table
      .columns=${results.columns ?? []}
      .rows=${rows}
      caption=${results.caption ?? ''}
      density=${density === 'compact' ? 'compact' : 'comfortable'}
      mobile-layout="list"
      .mobileList=${results.mobileList ?? null}
      min-width="520"
    ></x-2350307-dashboar-dashboard-boilerplate-data-table>`;
  }

  _renderResults(d) {
    const results = d.results ?? {};
    const density = this._currentDensity();
    const rows = results.rows ?? [];
    const chips = d.chips ?? [];
    const pagination = d.pagination ?? {page: 1, pageCount: 1, pageSize: 25};
    // Empty because of filters: say so and offer the way out.
    const filteredEmpty = results.state === 'empty' && chips.length > 0;
    const body = filteredEmpty
      ? html`<x-2350307-dashboar-dashboard-boilerplate-view-state
          state="empty"
          heading=${i18n.getMessage('No conversations match these filters')}
          body=${results.stateMessage ?? ''}
          action-label=${i18n.getMessage('Clear filters')}
          @dbp-view-state:action=${() => this._onClearChips()}
        ></x-2350307-dashboar-dashboard-boilerplate-view-state>`
      : html`
          <p class="order">${i18n.getMessage('Sorted by last activity, newest first')}</p>
          <div class="table-wrap">${this._renderTable(results, rows, density)}</div>
          ${this._renderCards(rows)}
          <x-2350307-dashboar-dashboard-boilerplate-pagination
            .page=${pagination.page}
            .pageCount=${pagination.pageCount}
            .pageSize=${this._currentPageSize()}
            .pageSizes=${[25, 50, 100]}
            @dbp-pagination:page-change=${(event) => this._onPage(event)}
            @dbp-pagination:page-size-change=${(event) => this._onPageSize(event)}
          ></x-2350307-dashboar-dashboard-boilerplate-pagination>
        `;
    return html`
      <div class="toolbar">
        <div class="chips">
          <p class="count" role="status">${results.countText ?? ''}</p>
          <x-2350307-dashboar-dashboard-boilerplate-applied-filters
            .filters=${chips}
            @dbp-applied-filters:remove=${(event) => this._onRemoveChip(event)}
            @dbp-applied-filters:clear=${() => this._onClearChips()}
          ></x-2350307-dashboar-dashboard-boilerplate-applied-filters>
        </div>
        <div class="density">
          <x-2350307-dashboar-dashboard-boilerplate-segmented-control
            label=${i18n.getMessage('Density')}
            look="box"
            size="sm"
            value=${density}
            .options=${DENSITIES.map((option) => ({value: option.value, label: DENSITY_LABEL[option.value](), icon: option.icon}))}
            @dbp-segmented-control:change=${(event) => this._onDensity(event)}
          ></x-2350307-dashboar-dashboard-boilerplate-segmented-control>
        </div>
      </div>
      <div class="results ${density === 'cards' ? 'cards-mode' : ''}">
        <x-2350307-dashboar-dashboard-boilerplate-section-card
          state=${filteredEmpty ? 'ready' : (results.state ?? 'ready')}
          state-message=${results.stateMessage ?? ''}
          compact
        >
          ${body}
        </x-2350307-dashboar-dashboard-boilerplate-section-card>
      </div>
    `;
  }

  render() {
    const d = this._d();
    return html`
      <div class="root">
        <div class="page">
          ${this._renderHeader(d)} ${this._renderFilters(d)} ${this._renderResults(d)}
        </div>
      </div>
    `;
  }
}
