import {html, css, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../../atoms/status-badge/status-badge.js';
import '../../molecules/activity-list/activity-list.js';
import '../../molecules/bar-list/bar-list.js';
import '../../molecules/kpi-tile/kpi-tile.js';
import '../../molecules/page-header/page-header.js';
import '../../molecules/section-card/section-card.js';
import '../../organisms/chart-card/chart-card.js';
import '../../organisms/data-table/data-table.js';
import '../../organisms/filter-bar/filter-bar.js';
import '../../organisms/health-score-card/health-score-card.js';
import '../../organisms/share-breakdown/share-breakdown.js';
import '../../organisms/trend-chart/trend-chart.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';

/**
 * @typedef {object} OverviewData
 * @property {{eyebrow?: string, heading: string, lead?: string, caption?: string,
 *   status?: {tone?: string, label: string, href?: string}}} header Page header. `status` is the freshness badge.
 * @property {{range?: {start: string, end: string, dynamicTimeRange?: string}, presets?: object[],
 *   selects?: {id: string, label: string, value: string, options: {value: string, label: string}[]}[],
 *   compare?: boolean | null, compareLabel?: string, refreshLabel?: string, appliedCount?: number,
 *   status?: string, periodText?: string}} filters Filter bar state and the period sentence under it.
 * @property {{state?: string, items: object[]}} kpis Four kpi-tiles; `state` applies to all of them.
 * @property {{state?: string, heading: string, description?: string, view?: string, label?: string,
 *   legend?: object[], average?: boolean, dates: string[], series: object[], strip?: object, yMax?: number,
 *   table?: {caption: string, columns: object[], rows: object[]}}} trend Chart card with trend chart and table.
 * @property {{state?: string, heading: string, description?: string, score: number, target?: number,
 *   delta?: object, status?: object, subscores?: object[], linkLabel?: string, href?: string}} health Health score.
 * @property {{topAgents: object, modelCost: object, outcomes: object}} summaries Three summary cards, each
 *   with its own `state`. topAgents is {heading, description, items, link}; the others are share-breakdown data.
 * @property {{state?: string, heading: string, badge?: object, emptyText?: string, items: object[]}} attention
 *   Activity list in attention layout.
 * @property {{state?: string, heading: string, link?: object, emptyText?: string, items: object[]}} recent
 *   Activity list in recent layout.
 */

const SHOWS_CONTENT = new Set(['ready', 'stale', 'partial']);
const showsContent = (state) => SHOWS_CONTENT.has(state ?? 'ready');

/**
 * Overview page: header with freshness and filters, KPI tiles, the agent-runs
 * chart card, a health score, three summaries and the activity lists. Each
 * section reads its own `state`, so one section can show an error while the
 * others render. The filter bar's change and refresh are re-emitted as
 * `dbp-overview:filter-change` and `dbp-overview:refresh`. Below 40rem the bar's
 * Filters button toggles an inline panel with the same controls; the panel emits
 * the same `filter-change` details as the bar: `{id, value}` for a select and
 * `{compare}` for the compare switch. The template owns only `_filtersOpen`.
 * Layout breakpoints come from the template's inner root (container query).
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-overview-template')
export default class OverviewTemplate extends AIUXElement {
  /** Page data, see OverviewData. */
  @property({type: Object, description: i18n.getMessage('Overview page data, as documented in the template')})
  data = {};

  /** Whether the inline filter panel is open below 40rem. */
  @state() _filtersOpen = false;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* The inner root is the size container; the page's @container rule and the Tailwind @min- variants measure it. */
    .page-root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    .page {
      min-width: 0;
      max-width: 100%;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      color: var(--color-text-primary);
      box-sizing: border-box;
    }
    @container (min-width: 40rem) {
      .page {
        padding: 24px;
      }
    }
    /* The notice sits above the organism; the organism takes the rest of the grid cell. */
    .own-card {
      display: flex;
      flex-direction: column;
      gap: 8px;
      height: 100%;
      min-width: 0;
    }
    .own-card > :last-child {
      flex: 1;
      min-height: 0;
    }
    .period {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    /* The filter column is a container of the filter bar's own width, so the panel and the bar switch at the same 40rem. */
    .filters {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
      max-width: 100%;
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
    }
    /* Below 40rem the bar shows one Filters button; this panel holds the same controls. From 40rem the bar
       shows them, so the panel stays hidden there. */
    .filter-panel {
      display: none;
      flex-direction: column;
      gap: 12px;
      padding: 12px;
      min-width: 0;
      border-radius: var(--radius-box, 12px);
      background: var(--color-base-100);
      box-shadow: inset 0 0 0 1px var(--color-border-subtle);
    }
    .filter-panel.is-open {
      display: flex;
    }
    @container (min-width: 40rem) {
      .filter-panel,
      .filter-panel.is-open {
        display: none;
      }
    }
    /* Two summaries per row from 40rem: an odd last card spans the row instead of standing alone. */
    @container (min-width: 40rem) and (max-width: 63.99rem) {
      .summaries > :last-child:nth-child(odd) {
        grid-column: 1 / -1;
      }
    }
    .panel-field {
      display: block;
      min-width: 0;
    }
    .panel-switch {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      font-size: 13px;
      color: var(--color-text-primary);
    }
    .panel-switch input:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .footer-link {
      font-size: 13px;
      font-weight: 600;
      color: var(--color-primary);
      text-decoration: none;
    }
    .footer-link:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    @media (max-width: 39.99rem) {
      .footer-link {
        min-height: 44px;
        display: inline-flex;
        align-items: center;
      }
      .panel-switch {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .filter-panel {
        border: 1px solid CanvasText;
      }
    }
  `;

  // Retry on a section's error view. Actions from a view-state inside the body belong to the
  // body, so only the card's own action (the target is the card itself) is re-emitted.
  onCardAction(event) {
    if (event.target !== event.currentTarget) return;
    emit(this, 'dbp-overview:refresh', {});
  }

  /**
   * Wraps a section in a section-card so its state can replace the body. The body
   * shows only in the ready, stale and partial states.
   */
  renderCard(section, {heading = '', description = '', badge = null, footer = null, body = nothing} = {}) {
    const state = section?.state ?? 'ready';
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card
      heading=${heading}
      description=${description}
      state=${state}
      state-message=${section?.stateMessage ?? ''}
      @dbp-view-state:action=${this.onCardAction}
    >
      ${badge
        ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badge" tone=${badge.tone ?? 'neutral'} label=${badge.label} size="sm"></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
        : nothing}
      ${showsContent(state) ? body : nothing}
      ${footer && showsContent(state) ? html`<div slot="footer">${footer}</div>` : nothing}
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  // Stale and partial data: a warning badge above the organism, which has no state of its own.
  stateNotice(section) {
    const state = section?.state;
    if (state !== 'stale' && state !== 'partial') return nothing;
    const fallback = state === 'stale' ? i18n.getMessage('Data is delayed') : i18n.getMessage('Some data is missing');
    return html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
      class="state-notice"
      tone="warning"
      label=${section.stateMessage || fallback}
    ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`;
  }

  // Organisms that draw their own card render alone when ready; stale and partial add a notice
  // above them; loading, error and empty use a section card with the same heading instead.
  renderOwnCard(section, organism, {heading = '', description = ''} = {}) {
    const state = section?.state ?? 'ready';
    if (state === 'ready') return organism;
    if (showsContent(state)) {
      return html`<div class="own-card">${this.stateNotice(section)}${organism}</div>`;
    }
    return this.renderCard(section, {heading, description, body: nothing});
  }

  renderHeader(header) {
    const status = header.status;
    return html`<x-2350307-dashboar-dashboard-boilerplate-page-header
      eyebrow=${header.eyebrow ?? ''}
      heading=${header.heading ?? ''}
      lead=${header.lead ?? ''}
      caption=${header.caption ?? ''}
    >
      ${status
        ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
            slot="badges"
            tone=${status.tone ?? 'neutral'}
            label=${status.label}
            href=${safeHref(status.href)}
          ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
        : nothing}
    </x-2350307-dashboar-dashboard-boilerplate-page-header>`;
  }

  renderFilters(filters) {
    return html`<div class="filters">
      <x-2350307-dashboar-dashboard-boilerplate-filter-bar
        .range=${filters.range ?? {}}
        .presets=${filters.presets ?? []}
        .selects=${filters.selects ?? []}
        .compare=${filters.compare ?? null}
        compare-label=${filters.compareLabel ?? ''}
        refresh-label=${filters.refreshLabel ?? ''}
        status=${filters.status ?? ''}
        .appliedCount=${filters.appliedCount ?? 0}
        .filtersExpanded=${this._filtersOpen}
        @dbp-filter-bar:change=${(event) => emit(this, 'dbp-overview:filter-change', event.detail)}
        @dbp-filter-bar:refresh=${() => emit(this, 'dbp-overview:refresh', {})}
        @dbp-filter-bar:open-filters=${() => {
          this._filtersOpen = !this._filtersOpen;
        }}
      ></x-2350307-dashboar-dashboard-boilerplate-filter-bar>
      ${this.renderFilterPanel(filters)}
      ${filters.periodText ? html`<p class="period">${filters.periodText}</p>` : nothing}
    </div>`;
  }

  // Below 40rem the bar's Filters button opens this inline panel, which holds the bar's selects and compare
  // switch. It emits the same details the bar does, so the page sees one filter-change either way.
  renderFilterPanel(filters) {
    const selects = Array.isArray(filters.selects) ? filters.selects : [];
    const hasCompare = filters.compare !== null && filters.compare !== undefined;
    if (selects.length === 0 && !hasCompare) return nothing;
    return html`<div class="filter-panel ${this._filtersOpen ? 'is-open' : ''}" role="group" aria-label=${i18n.getMessage('Filter options')}>
      ${selects.map(
        (select) => html`<x-2350307-dashboar-dashboard-boilerplate-select-field
          class="panel-field"
          name=${select.id}
          label=${select.label}
          size="sm"
          .options=${select.options ?? []}
          .value=${select.value ?? ''}
          @dbp-select-field:change=${(event) => emit(this, 'dbp-overview:filter-change', {id: select.id, value: event.detail.value})}
        ></x-2350307-dashboar-dashboard-boilerplate-select-field>`
      )}
      ${hasCompare
        ? html`<label class="panel-switch">
            <input
              type="checkbox"
              role="switch"
              class="aiux-toggle"
              aria-checked=${filters.compare ? 'true' : 'false'}
              .checked=${live(Boolean(filters.compare))}
              @change=${(event) => {
                emit(this, 'dbp-overview:filter-change', {compare: event.target.checked});
                // Resync the switch to the host's value now: live() puts the native state back if the host did not update.
                this.requestUpdate();
              }}
            />
            <span>${filters.compareLabel || i18n.getMessage('Compare to previous period')}</span>
          </label>`
        : nothing}
    </div>`;
  }

  renderKpis(kpis) {
    const state = kpis.state ?? 'ready';
    return html`<section class="grid grid-cols-2 gap-3 @min-[64rem]:grid-cols-4 @min-[64rem]:gap-4" aria-label=${i18n.getMessage('Key indicators')}>
      ${(kpis.items ?? []).map(
        (kpi) => html`<x-2350307-dashboar-dashboard-boilerplate-kpi-tile
          .label=${kpi.label}
          .value=${kpi.value ?? null}
          .format=${kpi.format ?? 'integer'}
          .delta=${kpi.delta ?? null}
          .sub=${kpi.sub ?? ''}
          .link=${kpi.link ?? null}
          .help=${kpi.help ?? null}
          .visual=${'sparkline'}
          .trend=${kpi.trend ?? []}
          .trendTone=${kpi.trendTone ?? 'series-1'}
          .state=${state}
        ></x-2350307-dashboar-dashboard-boilerplate-kpi-tile>`
      )}
    </section>`;
  }

  renderTrend(trend) {
    const state = trend.state ?? 'ready';
    const table = trend.table ?? {};
    return html`<x-2350307-dashboar-dashboard-boilerplate-chart-card
      heading=${trend.heading ?? ''}
      description=${trend.description ?? ''}
      view=${trend.view ?? 'chart'}
      state=${state}
      state-message=${trend.stateMessage ?? ''}
      .legend=${trend.legend ?? []}
      @dbp-view-state:action=${this.onCardAction}
    >
      ${showsContent(state)
        ? html`<x-2350307-dashboar-dashboard-boilerplate-trend-chart
            slot="chart"
            label=${trend.label ?? ''}
            format="integer"
            .dates=${trend.dates ?? []}
            .series=${trend.series ?? []}
            .average=${Boolean(trend.average)}
            .strip=${trend.strip ?? null}
            .yMax=${trend.yMax ?? null}
          ></x-2350307-dashboar-dashboard-boilerplate-trend-chart>
          <x-2350307-dashboar-dashboard-boilerplate-data-table
            slot="table"
            caption=${table.caption ?? ''}
            .columns=${table.columns ?? []}
            .rows=${table.rows ?? []}
          ></x-2350307-dashboar-dashboard-boilerplate-data-table>`
        : nothing}
    </x-2350307-dashboar-dashboard-boilerplate-chart-card>`;
  }

  renderHealth(health) {
    return this.renderOwnCard(
      health,
      html`<x-2350307-dashboar-dashboard-boilerplate-health-score-card
        heading=${health.heading ?? ''}
        description=${health.description ?? ''}
        link-label=${health.linkLabel ?? ''}
        href=${safeHref(health.href)}
        .score=${health.score ?? null}
        .target=${health.target ?? 80}
        .delta=${health.delta ?? null}
        .status=${health.status ?? null}
        .subscores=${health.subscores ?? []}
      ></x-2350307-dashboar-dashboard-boilerplate-health-score-card>`,
      {heading: health.heading ?? '', description: health.description ?? ''}
    );
  }

  renderTopAgents(section) {
    const link = section.link;
    return this.renderCard(section, {
      heading: section.heading ?? '',
      description: section.description ?? '',
      footer: link
        ? html`<a class="footer-link" href=${safeHref(link.href)}>${link.label}</a>`
        : null,
      body: html`<x-2350307-dashboar-dashboard-boilerplate-bar-list
        label=${section.heading ?? ''}
        ranked
        .items=${section.items ?? []}
        format="integer"
      ></x-2350307-dashboar-dashboard-boilerplate-bar-list>`
    });
  }

  renderSummaries(summaries) {
    const {topAgents = {}, modelCost = {}, outcomes = {}} = summaries;
    const shareCard = (section) => this.renderOwnCard(
      section,
      html`<x-2350307-dashboar-dashboard-boilerplate-share-breakdown
        heading=${section.heading ?? ''}
        description=${section.description ?? ''}
        legend=${section.legend ?? 'table'}
        bar-size=${section.barSize ?? 'sm'}
        .segments=${section.segments ?? []}
        .total=${section.total ?? null}
        .note=${section.note ?? null}
        .badge=${section.badge ?? null}
      ></x-2350307-dashboar-dashboard-boilerplate-share-breakdown>`,
      {heading: section.heading ?? '', description: section.description ?? ''}
    );
    return html`<div class="summaries grid grid-cols-1 gap-4 @min-[40rem]:grid-cols-2 @min-[64rem]:grid-cols-3">
      ${this.renderTopAgents(topAgents)}
      ${shareCard(modelCost)}
      ${shareCard(outcomes)}
    </div>`;
  }

  renderActivity(section, variant, extra = {}) {
    return this.renderCard(section, {
      heading: section.heading ?? '',
      badge: section.badge ?? null,
      footer: extra.link ? html`<a class="footer-link" href=${safeHref(extra.link.href)}>${extra.link.label}</a>` : null,
      body: html`<x-2350307-dashboar-dashboard-boilerplate-activity-list
        label=${section.heading ?? ''}
        variant=${variant}
        empty-text=${section.emptyText ?? ''}
        .items=${section.items ?? []}
      ></x-2350307-dashboar-dashboard-boilerplate-activity-list>`
    });
  }

  render() {
    const data = this.data ?? {};
    return html`<div class="page-root">
      <div class="page bg-base-200">
        ${this.renderHeader(data.header ?? {})}
        ${this.renderFilters(data.filters ?? {})}
        ${this.renderKpis(data.kpis ?? {})}
        <div class="grid grid-cols-1 gap-4 @min-[64rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          ${this.renderTrend(data.trend ?? {})}
          ${this.renderHealth(data.health ?? {})}
        </div>
        ${this.renderSummaries(data.summaries ?? {})}
        <div class="grid grid-cols-1 gap-4 @min-[64rem]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          ${this.renderActivity(data.attention ?? {}, 'attention')}
          ${this.renderActivity(data.recent ?? {}, 'recent', {link: data.recent?.link})}
        </div>
      </div>
    </div>`;
  }
}
