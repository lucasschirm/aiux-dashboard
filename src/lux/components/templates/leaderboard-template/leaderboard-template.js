/**
 * Widget leaderboard page (docs/design/canvas/Leaderboard.dc.html).
 *
 * `data` is the only input:
 * @typedef {object} LeaderboardData
 * @property {{breadcrumbs: {label: string, href?: string}[], heading: string, lead: string, caption: string, badge?: {tone: string, label: string}}} page
 * @property {{mode: 'sample'|'live', notice?: {type: string, title: string, message: string}|null}} source
 * @property {{range: {start: string, end: string, dynamicTimeRange: string}, presets: object[], selects: {id: string, label: string, value: string, options: {value: string, label: string}[]}[],
 *   sources: {value: string[], options: {value: string, label: string, count?: number}[]}, jtbd: {value: string[], options: {value: string, label: string}[]}, testTraffic: boolean}} filters
 * @property {{state: string, periodText: string, items: object[]}} kpis KPI tiles as kpi-tile properties (label, value, format, delta, sub);
 *   periodText is the comparison period in words (for example 'vs previous 28 days'), shown after the widget count
 * @property {{state: string, steps: object[], sideTiles: object[]}} funnel
 * @property {{state: string, items: {id: string, title: string, meta: string, date: string}[]}} changes
 * @property {{state: string, filtered?: boolean, rows: object[], quickFilters: {value: string, label: string}[], healthMap: object, details: Record<string, object>, note: string}} table
 *   `filtered` is true when a filter is off its default; an empty table then offers Clear filters.
 * @property {{selectedId?: string|null, quickFilter?: string}} initial Drawer row and quick filter from the page. A new
 *   value from the page replaces the local choice (no event); the same value sent again keeps it. An unknown quick filter
 *   falls back to 'all'; a seed that arrives before the quick filter list applies when the list arrives.
 *
 * Events: dbp-leaderboard:source-change {value}, dbp-leaderboard:filter-change {id, value},
 * dbp-leaderboard:detail-change {id: string|null} (a row opens the drawer, or the drawer closes; only on a change),
 * dbp-leaderboard:quick-filter-change {value}, dbp-leaderboard:clear-filters {} (the empty table's action, shown only when `filtered`).
 * The template owns transient UI state only: the open drawer and its row, quick filter, sort and collapsed filters.
 */
import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-alert';
import '../../molecules/page-header/page-header.js';
import '../../molecules/segmented-control/segmented-control.js';
import '../../molecules/multi-select/multi-select.js';
import '../../molecules/kpi-tile/kpi-tile.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/view-state/view-state.js';
import '../../molecules/funnel-chart/funnel-chart.js';
import '../../molecules/label-value-list/label-value-list.js';
import '../../molecules/activity-list/activity-list.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import '../../organisms/filter-bar/filter-bar.js';
import '../../organisms/quick-filters/quick-filters.js';
import '../../organisms/data-table/data-table.js';
import '../../organisms/widget-detail/widget-detail.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';
import {formatValue} from '../../shared/format.js';

const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const SECTION_STATES = new Set(['loading', 'error', 'empty']);

const QUICK_FILTERS_TAG = 'x-2350307-dashboar-dashboard-boilerplate-quick-filters';
const TOGGLE_PILL_TAG = 'x-2350307-dashboar-dashboard-boilerplate-toggle-pill';

@customElement('x-2350307-dashboar-dashboard-boilerplate-leaderboard-template')
export default class LeaderboardTemplate extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Page data: sections, filters, rows and details (see the typedef in this file)')})
  data = {};

  // Transient UI state: the template owns it.
  @state() _selectedId = null;
  @state() _quick = 'all';
  @state() _sort = {key: 'shown', dir: 'desc'};
  @state() _filtersOpen = false;

  // A page seed for the quick filter that arrived before the list did; applied when the list arrives.
  _pendingQuick = null;

  // Clear filters was pressed: its button goes once rows return, so focus moves on when they do.
  _restoreFocus = false;

  static styles = [
    css`
      :host {
        display: block;
        min-width: 0;
      }
      /* The inner root is the size container; the page's @container rules and the filter card's measure it. */
      .root {
        container-type: inline-size;
        contain-intrinsic-inline-size: 20rem;
        min-width: 0;
        max-width: 100%;
      }
      .page {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
        min-height: 100%;
        box-sizing: border-box;
        padding: 16px;
        background: var(--color-base-200);
        color: var(--color-text-primary);
      }
      .section {
        min-width: 0;
      }
      .section-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: 4px 12px;
        margin-bottom: 12px;
      }
      .head-title {
        margin: 0;
        font-size: 20px;
        line-height: 28px;
        font-weight: 600;
        color: var(--color-text-primary);
      }
      .section-meta {
        margin: 0;
        font-size: 12px;
        line-height: 18px;
        color: var(--color-text-tertiary);
      }
      .kpis {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .kpis > li {
        min-width: 0;
      }
      .split {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 20px;
        align-items: stretch;
      }
      .split > * {
        min-width: 0;
      }
      .advanced {
        display: none;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 16px;
        min-width: 0;
        margin-top: 12px;
      }
      /* Each multi-select field is 24rem wide, or as wide as its container when that is smaller. */
      .advanced > x-2350307-dashboar-dashboard-boilerplate-multi-select {
        width: 24rem;
        max-width: 100%;
      }
      .advanced.is-open {
        display: flex;
      }
      .toggle {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 32px;
        padding: 4px 8px;
        font-size: 13px;
        color: var(--color-text-primary);
      }
      .source-note {
        font-size: 12px;
        line-height: 18px;
        color: var(--color-text-tertiary);
      }
      .footnote {
        margin: 0;
        font-size: 12px;
        line-height: 18px;
        color: var(--color-text-tertiary);
      }
      /* The card is the container: the filter-bar and the advanced panel measure the same width. */
      .filters-card {
        /* The card's lists open over the sections below it, so the card paints above them. */
        position: relative;
        z-index: 20;
        container-type: inline-size;
        padding: 12px;
        border-radius: var(--radius-box, 12px);
        background: var(--color-base-100);
        /* An inset shadow draws the edge without taking width, so the card's content width is the filter-bar's width. */
        box-shadow: inset 0 0 0 1px var(--color-border-subtle);
      }
      .filters-row {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
      }
      .footer-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .footer-actions a,
      .footer-actions button {
        font: inherit;
        font-size: 13px;
      }
      .target:focus-visible,
      .toggle input:focus-visible {
        outline-style: solid;
        outline-width: 2px;
        outline-offset: 2px;
        outline-color: var(--color-primary);
      }
      /* Layout reflows on the template's own width (container queries); the 44px target rule is the viewport's. */
      @container (min-width: 40rem) {
        .kpis {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
      }
      /* The advanced filters show from 40rem of the filter card, the width the filter-bar measures its own collapse on. */
      @container (min-width: 40rem) {
        .advanced {
          display: flex;
        }
      }
      @container (min-width: 64rem) {
        .page {
          padding: 24px;
        }
        .filters-card {
          padding: 14px 16px;
        }
        .kpis {
          grid-template-columns: repeat(6, minmax(0, 1fr));
        }
        .split {
          grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
        }
        .filters-row {
          flex-direction: row;
          flex-wrap: wrap;
          align-items: flex-end;
        }
      }
      @media (max-width: 39.99rem) {
        .target {
          min-height: 44px;
        }
        .filters-toggle {
          min-height: 44px;
        }
        .toggle {
          min-height: 44px;
        }
        .footer-actions a,
        .footer-actions button {
          min-height: 44px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        * {
          transition: none !important;
        }
      }
    `
  ];

  // Clear filters removes the button that had focus. Focus moves to the All widgets chip, the control that shows the
  // reset, once the page's data no longer reports filters (rows or not). Until then the button keeps focus.
  updated(changed) {
    if (!this._restoreFocus || !changed.has('data')) return;
    // Wait while the page still reports filters; once they are reset (rows or not), the Clear button goes
    // away, so focus the always-present "All widgets" chip and stop waiting. A clear that the page has not
    // applied yet keeps focus on the button.
    if (this.data?.table?.filtered === true) return;
    this._restoreFocus = false;
    this.renderRoot.querySelector(QUICK_FILTERS_TAG)?.shadowRoot?.querySelector(`${TOGGLE_PILL_TAG}[value="all"]`)?.focus();
  }

  willUpdate(changed) {
    if (!changed.has('data')) return;
    const data = this.data ?? {};
    if (Object.keys(data).length === 0) return;
    const next = data.initial ?? {};
    const before = changed.get('data')?.initial ?? {};
    // A page value that differs from the previous data replaces the local choice. It is not an event, and the
    // same value sent again on a reload leaves the user's choice alone.
    if ((next.selectedId ?? null) !== (before.selectedId ?? null)) {
      this._selectedId = next.selectedId ?? null;
    }
    if (next.quickFilter !== before.quickFilter) {
      this._pendingQuick = {value: next.quickFilter};
    }
    // The quick filter is validated against the list, so a seed waits for a render that carries the list.
    const known = new Set((data.table?.quickFilters ?? []).map((filter) => filter.value));
    if (this._pendingQuick && known.size > 0) {
      const value = this._pendingQuick.value;
      this._quick = typeof value === 'string' && known.has(value) ? value : 'all';
      this._pendingQuick = null;
    }
  }

  onSource(event) {
    emit(this, 'dbp-leaderboard:source-change', {value: event.detail.value});
  }

  onFilterBar(event) {
    const detail = event.detail ?? {};
    if (detail.range) emit(this, 'dbp-leaderboard:filter-change', {id: 'range', value: detail.range});
    else if (detail.id !== undefined) emit(this, 'dbp-leaderboard:filter-change', {id: detail.id, value: detail.value});
    else if (detail.compare !== undefined) emit(this, 'dbp-leaderboard:filter-change', {id: 'compare', value: detail.compare});
  }

  onMultiSelect(id, event) {
    emit(this, 'dbp-leaderboard:filter-change', {id, value: event.detail.value});
  }

  onTestTraffic(event) {
    emit(this, 'dbp-leaderboard:filter-change', {id: 'testTraffic', value: event.target.checked});
  }

  // Sets the open row and reports it; an unchanged value (closing a closed drawer, reselecting the open row) emits nothing.
  setSelectedId(id) {
    if (this._selectedId === id) return;
    this._selectedId = id;
    emit(this, 'dbp-leaderboard:detail-change', {id});
  }

  closeDrawer() {
    this.setSelectedId(null);
  }

  // The page resets the filters; the template only reports the choice.
  onClearFilters() {
    this._restoreFocus = true;
    emit(this, 'dbp-leaderboard:clear-filters', {});
  }

  onQuickFilter(event) {
    const value = event.detail.value;
    if (value === this._quick) return;
    this._quick = value;
    emit(this, 'dbp-leaderboard:quick-filter-change', {value});
  }

  sectionState(section) {
    return section?.state && SECTION_STATES.has(section.state) ? section.state : 'ready';
  }

  // Applied advanced filters: source, JTBD and test traffic. The Filters (n) count on small screens.
  appliedCount(filters) {
    return (filters.sources?.value?.length ? 1 : 0) + (filters.jtbd?.value?.length ? 1 : 0) + (filters.testTraffic ? 1 : 0);
  }

  renderKpis(kpis, count) {
    const items = Array.isArray(kpis?.items) ? kpis.items : [];
    // Two complete messages per count form (one widget, or the rest), each with and without the period text.
    const number = formatValue(count, 'integer');
    const meta = count === 1
      ? kpis?.periodText
        ? i18n.getMessage('{0} widget · based on the filters above · {1}', [number, kpis.periodText])
        : i18n.getMessage('{0} widget · based on the filters above', [number])
      : kpis?.periodText
        ? i18n.getMessage('{0} widgets · based on the filters above · {1}', [number, kpis.periodText])
        : i18n.getMessage('{0} widgets · based on the filters above', [number]);
    return html`<section class="section" aria-labelledby="h-portfolio">
      <div class="section-head">
        <h2 id="h-portfolio" class="head-title">${i18n.getMessage('Portfolio')}</h2>
        <p class="section-meta">${meta}</p>
      </div>
      ${this.sectionState(kpis) === 'ready'
        ? html`<ul class="kpis" aria-label=${i18n.getMessage('Portfolio KPIs')}>
            ${items.map(
              (kpi) => html`<li><x-2350307-dashboar-dashboard-boilerplate-kpi-tile
                size="compact"
                label=${kpi.label ?? ''}
                .value=${kpi.value ?? null}
                format=${kpi.format ?? 'integer'}
                .delta=${kpi.delta ?? null}
                sub=${kpi.sub ?? ''}
              ></x-2350307-dashboar-dashboard-boilerplate-kpi-tile></li>`
            )}
          </ul>`
        : html`<x-2350307-dashboar-dashboard-boilerplate-view-state state=${this.sectionState(kpis)} heading=${i18n.getMessage('KPIs unavailable')}></x-2350307-dashboar-dashboard-boilerplate-view-state>`}
    </section>`;
  }

  renderFunnel(funnel) {
    const state = this.sectionState(funnel);
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${i18n.getMessage('Signal funnel')} heading-level="2" state=${state} description=${i18n.getMessage('Signals received in the period, followed to completion')}>
      <x-2350307-dashboar-dashboard-boilerplate-funnel-chart .steps=${funnel.steps ?? []} format="integer" layout="grid" bar-size="md" label=${i18n.getMessage('Signal funnel stages')}></x-2350307-dashboar-dashboard-boilerplate-funnel-chart>
      <div class="side-tiles">
        <x-2350307-dashboar-dashboard-boilerplate-label-value-list .items=${funnel.sideTiles ?? []} layout="grid"></x-2350307-dashboar-dashboard-boilerplate-label-value-list>
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  renderChanges(changes) {
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${i18n.getMessage('Widget changes in this window')} heading-level="2" state=${this.sectionState(changes)}>
      <x-2350307-dashboar-dashboard-boilerplate-activity-list
        variant="timeline"
        label=${i18n.getMessage('Widget changes in this window')}
        empty-text=${i18n.getMessage('No widget changes in this window')}
        .items=${changes.items ?? []}
      ></x-2350307-dashboar-dashboard-boilerplate-activity-list>
      <p slot="footer" class="source-note">${i18n.getMessage('Source: audit history of the widget table.')}</p>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  renderFilters(filters) {
    const selects = Array.isArray(filters.selects) ? filters.selects : [];
    const count = this.appliedCount(filters);
    return html`<section class="filters-card" aria-label=${i18n.getMessage('Global filters')}>
      <x-2350307-dashboar-dashboard-boilerplate-filter-bar
        .range=${filters.range}
        .presets=${filters.presets ?? []}
        .selects=${selects}
        .appliedCount=${count}
        .filtersExpanded=${this._filtersOpen}
        @dbp-filter-bar:change=${this.onFilterBar}
        @dbp-filter-bar:open-filters=${() => {
          this._filtersOpen = !this._filtersOpen;
        }}
      ></x-2350307-dashboar-dashboard-boilerplate-filter-bar>
      <div class="advanced ${this._filtersOpen ? 'is-open' : ''}" id="advanced-filters">
        <x-2350307-dashboar-dashboard-boilerplate-multi-select
          label=${i18n.getMessage('Source system')}
          all-label=${i18n.getMessage('All sources')}
          .options=${filters.sources?.options ?? []}
          .value=${filters.sources?.value ?? []}
          @dbp-multi-select:change=${(event) => this.onMultiSelect('sources', event)}
        ></x-2350307-dashboar-dashboard-boilerplate-multi-select>
        <x-2350307-dashboar-dashboard-boilerplate-multi-select
          label=${i18n.getMessage('JTBD')}
          all-label=${i18n.getMessage('All categories')}
          .options=${filters.jtbd?.options ?? []}
          .value=${filters.jtbd?.value ?? []}
          @dbp-multi-select:change=${(event) => this.onMultiSelect('jtbd', event)}
        ></x-2350307-dashboar-dashboard-boilerplate-multi-select>
        <label class="toggle">
          <input
            type="checkbox"
            class="aiux-toggle ${FOCUS_RING}"
            .checked=${!!filters.testTraffic}
            @change=${this.onTestTraffic}
          />
          ${i18n.getMessage('Include test traffic')}
        </label>
      </div>
    </section>`;
  }

  renderTable(table, rows) {
    const state = this.sectionState(table);
    const quickFilters = (table.quickFilters ?? []).map((filter) => ({
      value: filter.value,
      label: filter.label,
      count: filter.value === 'all' ? table.rows?.length ?? 0 : (table.rows ?? []).filter((row) => row.health === filter.value).length
    }));
    const columns = [
      {key: 'name', label: i18n.getMessage('Widget'), type: 'text', captionKey: 'caption', width: 200, rowHeader: true},
      {key: 'health', label: i18n.getMessage('Health'), type: 'badge', badgeMap: table.healthMap ?? {}},
      {key: 'received', label: i18n.getMessage('Received'), type: 'number', format: 'integer', sortable: true},
      {key: 'shown', label: i18n.getMessage('Shown'), type: 'number', format: 'integer', sortable: true},
      {key: 'showRate', label: i18n.getMessage('Show rate'), type: 'number', format: 'percent', sortable: true, digits: 1},
      {key: 'eng', label: i18n.getMessage('Engagement'), type: 'number', format: 'percent', sortable: true, digits: 1},
      {key: 'dismiss', label: i18n.getMessage('Dismissed'), type: 'number', format: 'percent', sortable: true, digits: 1},
      {key: 'completed', label: i18n.getMessage('Completed'), type: 'number', format: 'integer', sortable: true},
      {key: 'rank', label: i18n.getMessage('Avg rank'), type: 'number', sortable: true},
      {key: 'trend', label: i18n.getMessage('Trend (12 wk)'), type: 'trend'}
    ];
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${i18n.getMessage('Leaderboard')} heading-level="2" state=${state} description=${i18n.getMessage('Quick filters and sorting affect this table only')}>
      <div class="table-body">
        <x-2350307-dashboar-dashboard-boilerplate-quick-filters
          label=${i18n.getMessage('Quick filters')}
          .options=${quickFilters}
          value=${this._quick}
          shown-text=${String(rows.length)}
          .total=${table.rows?.length ?? 0}
          @dbp-quick-filters:change=${this.onQuickFilter}
        ></x-2350307-dashboar-dashboard-boilerplate-quick-filters>
        <x-2350307-dashboar-dashboard-boilerplate-data-table
          caption=${i18n.getMessage('Leaderboard widgets')}
          .columns=${columns}
          .rows=${rows}
          .sort=${this._sort}
          .selectable=${true}
          selected-id=${this._selectedId ?? ''}
          mobile-layout="list"
          .mobileList=${{titleKey: 'name', lineKeys: [], badgeKey: 'health', statsKeys: ['shown', 'eng', 'dismiss'], trendKey: 'trend', trailing: 'chevron'}}
          .minWidth=${900}
          empty-heading=${i18n.getMessage('No widgets match these filters')}
          empty-body=${i18n.getMessage('Widen the date range or clear the source, JTBD and quick filters.')}
          empty-action-label=${table.filtered ? i18n.getMessage('Clear filters') : ''}
          .state=${state === 'ready' ? 'ready' : state}
          @dbp-data-table:empty-action=${this.onClearFilters}
          @dbp-data-table:sort-change=${(event) => {
            this._sort = event.detail;
          }}
          @dbp-data-table:row-select=${(event) => this.setSelectedId(event.detail.id)}
        ></x-2350307-dashboar-dashboard-boilerplate-data-table>
        ${table.note ? html`<p class="footnote">${table.note}</p>` : nothing}
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  renderDrawer(table) {
    const detail = this._selectedId && table.details ? table.details[this._selectedId] : null;
    return html`<x-2350307-dashboar-dashboard-boilerplate-overlay-panel
      ?open=${!!detail}
      placement="end"
      heading=${detail?.name ?? ''}
      close-label=${i18n.getMessage('Close widget detail')}
      @dbp-overlay-panel:close=${this.closeDrawer}
    >
      ${detail
        ? html`<x-2350307-dashboar-dashboard-boilerplate-widget-detail
            hide-heading
            external-actions
            .widget=${detail}
            @dbp-widget-detail:close=${this.closeDrawer}
          ></x-2350307-dashboar-dashboard-boilerplate-widget-detail>`
        : nothing}
      <div class="footer-actions" slot="footer">
        <button type="button" class="aiux-btn target ${FOCUS_RING}" @click=${this.closeDrawer}>${i18n.getMessage('Close')}</button>
        ${detail?.editHref
          ? html`<a class="aiux-btn aiux-btn-primary target ${FOCUS_RING}" href=${safeHref(detail.editHref) || nothing}>${i18n.getMessage('Edit widget in Admin')}</a>`
          : nothing}
      </div>
    </x-2350307-dashboar-dashboard-boilerplate-overlay-panel>`;
  }

  render() {
    const data = this.data ?? {};
    const page = data.page ?? {};
    const source = data.source ?? {mode: 'sample'};
    const filters = data.filters ?? {};
    const table = data.table ?? {};
    const rows = (table.rows ?? []).filter((row) => this._quick === 'all' || row.health === this._quick);
    const notice = source.notice;
    return html`<div class="root"><div class="page">
      <x-2350307-dashboar-dashboard-boilerplate-page-header
        .breadcrumbs=${page.breadcrumbs ?? []}
        heading=${page.heading ?? ''}
        lead=${page.lead ?? ''}
        caption=${page.caption ?? ''}
      >
        ${page.badge
          ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badges" tone=${page.badge.tone} label=${page.badge.label}></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
          : nothing}
        <x-2350307-dashboar-dashboard-boilerplate-segmented-control
          slot="actions"
          label=${i18n.getMessage('Data source')}
          look="box"
          .options=${[
            {value: 'sample', label: i18n.getMessage('Sample data')},
            {value: 'live', label: i18n.getMessage('Live data')}
          ]}
          .value=${source.mode ?? 'sample'}
          @dbp-segmented-control:change=${this.onSource}
        ></x-2350307-dashboar-dashboard-boilerplate-segmented-control>
      </x-2350307-dashboar-dashboard-boilerplate-page-header>

      ${notice
        ? html`<aiux-alert-message type=${notice.type} alert-title=${notice.title} message=${notice.message}></aiux-alert-message>`
        : nothing}

      ${this.renderFilters(filters)}

      ${this.renderKpis(data.kpis, (table.rows ?? []).length)}

      <div class="split">
        ${this.renderFunnel(data.funnel ?? {})}
        ${this.renderChanges(data.changes ?? {})}
      </div>

      ${this.renderTable(table, rows)}
      ${this.renderDrawer(table)}
    </div></div>`;
  }
}
