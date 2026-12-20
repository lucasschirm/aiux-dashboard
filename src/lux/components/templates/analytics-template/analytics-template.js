import {html, css, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-alert';
import '@servicenow/aiux/aiux-components-tabs';
import '../../atoms/status-badge/status-badge.js';
import '../../molecules/kpi-tile/kpi-tile.js';
import '../../molecules/page-header/page-header.js';
import '../../molecules/search-field/search-field.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/select-field/select-field.js';
import '../../molecules/toggle-card/toggle-card.js';
import '../../molecules/funnel-chart/funnel-chart.js';
import '../../molecules/view-state/view-state.js';
import '../../organisms/data-table/data-table.js';
import '../../organisms/filter-bar/filter-bar.js';
import '../../organisms/outcome-levels/outcome-levels.js';
import '../../organisms/share-breakdown/share-breakdown.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';
import {formatValue} from '../../shared/format.js';

/**
 * @typedef {object} AnalyticsData
 * @property {string} [activeTab] Selected tab: overview, agents, tools, conversations or quality. A new value from the
 *   page replaces the local choice; the same value re-sent on a reload leaves the user's choice alone.
 * @property {{breadcrumbs: {label: string, href?: string}[], heading: string, lead?: string, caption?: string,
 *   badges?: {tone?: string, label: string, href?: string, icon?: string}[]}} header Page header.
 * @property {{range?: object, presets?: object[], selects?: object[], compare?: boolean | null,
 *   refreshLabel?: string, appliedCount?: number, periodText?: string}} filters Filter bar and period sentence.
 * @property {{id: string, label: string, count?: number}[]} tabs Tab definitions; `count` shows in the label.
 * @property {{state?: string, engagement: {state?: string, items: object[]}, flow1: {state?: string, heading: string,
 *   note?: string, tiles: object[]}, sources: {state?: string, heading: string, description?: string, legend?: string,
 *   barSize?: string, segments: object[], table: object, note?: string}, flow2: {state?: string, heading: string,
 *   link?: object, selectedTopic?: string, topics: object[], panels: Record<string, object>}}} overview Overview tab data.
 * @property {{state?: string, heading: string, description?: string, toolbar: object, columns: object[],
 *   rows: object[], footer?: object}} agents Agents tab data. The toolbar's search and selects filter and sort
 *   the rows in the template; the status line counts the shown rows.
 * @property {{state?: string, notice?: object, heading: string, toolbar?: object, columns: object[], rows: object[]}} tools
 *   Tools tab data; `notice` is the info alert above the table. The toolbar's search and "Only tools with errors"
 *   checkbox filter the rows.
 * @property {{heading: string, body: string, cta: {label: string, href: string}}} conversations Placeholder tab.
 * @property {{heading: string, body: string, cta: {label: string, href: string}}} quality Placeholder tab.
 */

const SHOWS_CONTENT = new Set(['ready', 'stale', 'partial']);
const showsContent = (state) => SHOWS_CONTENT.has(state ?? 'ready');

// Value of the toolbar select called `name`, or null when there is none.
const selectValue = (selects, name) => (selects ?? []).find((item) => item.name === name)?.value ?? null;
// Runs that are neither done nor failed: their status is unknown.
const unknownRuns = (row) => Math.max(0, (row.runs ?? 0) - (row.done ?? 0) - (row.failed ?? 0));
const SORT_KEYS = {runs: 'runs', failed: 'failed', median: 'median'};

/**
 * Analytics page: breadcrumbs and badges, the report filter bar, and five tabs
 * (Overview, Agents, Tools, Conversations, Quality). The template owns the active
 * tab (a new `activeTab` from the page replaces the user's choice), the selected case topic, the Agents and Tools toolbar state and the inline
 * filter panel. It re-emits `dbp-analytics:tab-change`, `dbp-analytics:topic-change`,
 * `dbp-analytics:filter-change`, `dbp-analytics:empty-action` (topic panel) and
 * `dbp-analytics:refresh` (a section's Retry, and the filter bar's refresh button).
 * Below 40rem the filter bar's Filters button toggles a panel with the same selects
 * and compare switch; the panel emits the bar's filter-change details (`{id, value}`
 * or `{compare}`). Flow tiles scroll horizontally below 40rem.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-analytics-template')
export default class AnalyticsTemplate extends AIUXElement {
  /** Page data, see AnalyticsData. */
  @property({type: Object, description: i18n.getMessage('Analytics page data, as documented in the template')})
  data = {};

  /** Whether the inline filter panel is open below 40rem. */
  @state() _filtersOpen = false;

  /** Active tab chosen by the user; null until the first switch. A new activeTab from the page replaces it. */
  @state() _tab = null;

  /** Case topic chosen by the user; null until the first click. */
  @state() _topic = null;

  /** Agents toolbar: search text, Show and Sort selects; null until the user changes them. */
  @state() _agentQuery = null;
  @state() _agentShow = null;
  @state() _agentSort = null;

  /** Tools toolbar: search text and the errors-only checkbox; null until the user changes them. */
  @state() _toolQuery = null;
  @state() _toolErrorsOnly = null;

  // Last topic card revealed, with the row it sits in; see revealSelectedTopic().
  _revealed = null;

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
    .stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    /* The filter column measures the filter bar's own width, so the panel and the bar switch at the same 40rem. */
    .filters {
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
    .heading-row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px 12px;
    }
    .h2 {
      margin: 0;
      font-size: 18px;
      line-height: 24px;
      font-weight: 650;
      color: var(--color-text-primary);
    }
    .funnel-title {
      margin: 0;
      font-size: 13px;
      line-height: 20px;
      font-weight: 600;
      color: var(--color-text-primary);
    }
    .period,
    .note {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .body {
      margin: 0;
      font-size: 13px;
      line-height: 20px;
      color: var(--color-text-secondary);
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 8px 12px;
      min-width: 0;
    }
    .toolbar > x-2350307-dashboar-dashboard-boilerplate-search-field {
      flex: 1 1 220px;
      max-width: 340px;
      min-width: 0;
    }
    .toolbar > x-2350307-dashboar-dashboard-boilerplate-select-field {
      flex: 0 0 180px;
      min-width: 0;
    }
    .check {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      font-size: 13px;
      color: var(--color-text-primary);
    }
    @media (max-width: 39.99rem) {
      .check,
      .panel-switch {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .filter-panel {
        border: 1px solid CanvasText;
      }
    }
    .link {
      font-size: 13px;
      font-weight: 600;
      color: var(--color-primary);
      text-decoration: none;
    }
    .link:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    @media (max-width: 39.99rem) {
      .link {
        min-height: 44px;
        display: inline-flex;
        align-items: center;
      }
    }
  `;

  currentTab() {
    return this._tab ?? this.data?.activeTab ?? 'overview';
  }

  // A new value from the page replaces the local choice. Re-sending the same value (a reload) keeps it.
  willUpdate(changed) {
    if (changed.has('data') && (changed.get('data')?.activeTab ?? null) !== (this.data?.activeTab ?? null)) {
      this._tab = this.data?.activeTab ?? null;
    }
  }

  currentTopic() {
    const flow2 = this.data?.overview?.flow2 ?? {};
    return this._topic ?? flow2.selectedTopic ?? flow2.topics?.[0]?.id ?? '';
  }

  onTab(event) {
    const next = event.detail?.id;
    if (!next || next === this.currentTab()) return;
    this._tab = next;
    emit(this, 'dbp-analytics:tab-change', {tab: next});
  }

  onTopic(id) {
    if (id === this.currentTopic()) return;
    this._topic = id;
    emit(this, 'dbp-analytics:topic-change', {topic: id});
  }

  // Brings the selected topic card into view by scrolling its row sideways (below 40rem the row scrolls).
  // Only the row's scrollLeft changes, so the window never scrolls. It runs once per (row, topic) pair:
  // a data change that keeps the same topic leaves the row where it is, and a new row element (a tab
  // switch back to Overview) or a new selected topic reveals again.
  revealSelectedTopic() {
    const row = this.renderRoot.querySelector('.topic-row');
    const id = this.currentTopic();
    const card = row?.querySelector(`[data-topic="${CSS.escape(id)}"]`);
    if (!row || !card || (this._revealed?.row === row && this._revealed?.id === id)) return;
    this._revealed = {row, id};
    const rowBox = row.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    if (cardBox.left < rowBox.left) row.scrollLeft -= rowBox.left - cardBox.left;
    else if (cardBox.right > rowBox.right) row.scrollLeft += cardBox.right - rowBox.right;
  }

  updated() {
    // Wait a frame: the cards take their final width only after this render is laid out.
    requestAnimationFrame(() => this.revealSelectedTopic());
  }

  // Stale and partial data: a warning badge above the share bar, which has no state of its own.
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

  // Retry on a section's error view: the card's own view-state. Actions from a view-state
  // inside the body belong to the body, so only the card's own action is re-emitted.
  onCardAction(event) {
    if (event.target !== event.currentTarget) return;
    emit(this, 'dbp-analytics:refresh', {});
  }

  /**
   * Wraps a section in a section-card so its state can replace the body. The body
   * shows only in the ready, stale and partial states.
   */
  renderCard(section, {heading = '', description = '', body = nothing} = {}) {
    const state = section?.state ?? 'ready';
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card
      heading=${heading}
      description=${description}
      state=${state}
      state-message=${section?.stateMessage ?? ''}
      @dbp-view-state:action=${this.onCardAction}
    >
      ${showsContent(state) ? body : nothing}
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  renderHeader(header) {
    return html`<x-2350307-dashboar-dashboard-boilerplate-page-header
      .breadcrumbs=${header.breadcrumbs ?? []}
      heading=${header.heading ?? ''}
      lead=${header.lead ?? ''}
      caption=${header.caption ?? ''}
    >
      ${(header.badges ?? []).map(
        (badge) => html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
          slot="badges"
          tone=${badge.tone ?? 'neutral'}
          label=${badge.label}
          icon=${badge.icon ?? ''}
          href=${safeHref(badge.href)}
        ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
      )}
    </x-2350307-dashboar-dashboard-boilerplate-page-header>`;
  }

  renderFilters(filters) {
    return html`<div class="stack filters">
      <x-2350307-dashboar-dashboard-boilerplate-filter-bar
        .range=${filters.range ?? {}}
        .presets=${filters.presets ?? []}
        .selects=${filters.selects ?? []}
        .compare=${filters.compare ?? null}
        refresh-label=${filters.refreshLabel ?? ''}
        .appliedCount=${filters.appliedCount ?? 0}
        .filtersExpanded=${this._filtersOpen}
        @dbp-filter-bar:change=${(event) => emit(this, 'dbp-analytics:filter-change', event.detail)}
        @dbp-filter-bar:refresh=${() => emit(this, 'dbp-analytics:refresh', {})}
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
          @dbp-select-field:change=${(event) => emit(this, 'dbp-analytics:filter-change', {id: select.id, value: event.detail.value})}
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
                emit(this, 'dbp-analytics:filter-change', {compare: event.target.checked});
                // Resync the switch to the host's value now: live() puts the native state back if the host did not update.
                this.requestUpdate();
              }}
            />
            <span>${filters.compareLabel || i18n.getMessage('Compare to previous period')}</span>
          </label>`
        : nothing}
    </div>`;
  }

  // Tile row: a grid from 40rem (3 columns) and 64rem (5 columns); a scroll-snap row below 40rem.
  renderTrack(label, items) {
    return html`<div
      class="flex gap-3 min-w-0 overflow-x-auto snap-x snap-mandatory @min-[40rem]:grid @min-[40rem]:grid-cols-3 @min-[40rem]:overflow-visible @min-[40rem]:snap-none @min-[64rem]:grid-cols-5"
      role="region"
      aria-label=${label}
    >${items}</div>`;
  }

  renderFlow1(flow1) {
    const state = flow1.state ?? 'ready';
    // Loading keeps the tiles in their loading state; empty and error show the section card instead.
    if (state !== 'loading' && !showsContent(state)) {
      return this.renderCard(flow1, {heading: flow1.heading ?? '', body: nothing});
    }
    return html`<section class="stack" aria-labelledby="flow1-heading">
      <div class="heading-row">
        <h2 id="flow1-heading" class="h2">${flow1.heading}</h2>
        ${flow1.note ? html`<p class="note">${flow1.note}</p>` : nothing}
      </div>
      ${this.renderTrack(
        i18n.getMessage('Resolve flow metrics'),
        (flow1.tiles ?? []).map(
          (tile) => html`<x-2350307-dashboar-dashboard-boilerplate-kpi-tile
            class="shrink-0 basis-[72%] snap-start min-w-0 @min-[40rem]:basis-auto"
            .label=${tile.label}
            .valueText=${tile.valueText ?? ''}
            .valueTone=${tile.valueTone ?? ''}
            .sub=${tile.sub ?? ''}
            .accent=${tile.accent ?? ''}
            .help=${tile.help ?? null}
            .state=${state}
          ></x-2350307-dashboar-dashboard-boilerplate-kpi-tile>`
        )
      )}
    </section>`;
  }

  renderEngagement(engagement) {
    const state = engagement.state ?? 'ready';
    const heading = i18n.getMessage('Engagement');
    if (state !== 'loading' && !showsContent(state)) {
      return this.renderCard(engagement, {heading, body: nothing});
    }
    return html`<section class="stack" aria-labelledby="engagement-heading">
      <h2 id="engagement-heading" class="h2">${heading}</h2>
      <div class="grid grid-cols-2 gap-3 @min-[64rem]:grid-cols-4" role="group" aria-label=${heading}>
        ${(engagement.items ?? []).map(
          (item) => html`<x-2350307-dashboar-dashboard-boilerplate-kpi-tile
            .label=${item.label}
            .value=${item.value ?? null}
            .format=${item.format ?? 'integer'}
            .sub=${item.sub ?? ''}
            .state=${state}
          ></x-2350307-dashboar-dashboard-boilerplate-kpi-tile>`
        )}
      </div>
    </section>`;
  }

  // The share bar is an organism with its own card, so it stands alone when content shows.
  // The answer table gets a second card, and the note sits under it (hidden with the content).
  renderSources(sources) {
    const state = sources.state ?? 'ready';
    const heading = sources.heading ?? '';
    if (!showsContent(state)) {
      return this.renderCard(sources, {heading, description: sources.description ?? '', body: nothing});
    }
    const table = sources.table ?? {};
    return html`<div class="stack">
      ${this.stateNotice(sources)}
      <x-2350307-dashboar-dashboard-boilerplate-share-breakdown
        heading=${heading}
        description=${sources.description ?? ''}
        legend=${sources.legend ?? 'inline'}
        bar-size=${sources.barSize ?? 'md'}
        .segments=${sources.segments ?? []}
      ></x-2350307-dashboar-dashboard-boilerplate-share-breakdown>
      ${this.renderCard({}, {
        heading: table.caption ?? '',
        body: html`<div class="stack">
          <x-2350307-dashboar-dashboard-boilerplate-data-table
            caption=${table.caption ?? ''}
            .columns=${table.columns ?? []}
            .rows=${table.rows ?? []}
          ></x-2350307-dashboar-dashboard-boilerplate-data-table>
          ${sources.note ? html`<p class="note">${sources.note}</p>` : nothing}
        </div>`
      })}
    </div>`;
  }

  renderTopicPanel(flow2) {
    const topic = this.currentTopic();
    const panel = flow2.panels?.[topic] ?? {};
    let body = nothing;
    if (panel.kind === 'levels') {
      body = html`<x-2350307-dashboar-dashboard-boilerplate-outcome-levels .levels=${panel.levels ?? []}></x-2350307-dashboar-dashboard-boilerplate-outcome-levels>`;
    } else if (panel.kind === 'funnels') {
      body = html`<div class="grid grid-cols-1 gap-4 @min-[40rem]:grid-cols-2">
        ${(panel.funnels ?? []).map(
          (funnel) => html`<div class="stack">
            <p class="funnel-title">${funnel.title}</p>
            <x-2350307-dashboar-dashboard-boilerplate-funnel-chart
              label=${funnel.title}
              format="integer"
              .steps=${funnel.steps ?? []}
              .showDrop=${funnel.showDrop ?? true}
            ></x-2350307-dashboar-dashboard-boilerplate-funnel-chart>
          </div>`
        )}
      </div>`;
    } else if (panel.kind === 'empty' && panel.empty) {
      body = html`<x-2350307-dashboar-dashboard-boilerplate-view-state
        state="empty"
        heading=${panel.empty.heading ?? ''}
        body=${panel.empty.body ?? ''}
        action-label=${panel.empty.actionLabel ?? ''}
        @dbp-view-state:action=${() => emit(this, 'dbp-analytics:empty-action', {})}
      ></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    return this.renderCard({}, {
      heading: panel.title ?? '',
      description: panel.description ?? '',
      body: html`<div class="stack">
        ${body}
        ${panel.kind === 'empty' ? nothing : html`<p class="note">${i18n.getMessage('Steps are ordered within one agent run. A drop means the user did not continue; it does not prove they abandoned the task.')}</p>`}
      </div>`
    });
  }

  renderFlow2(flow2) {
    const state = flow2.state ?? 'ready';
    // Loading, empty and error replace the topics and the panel with one section card.
    if (!showsContent(state)) {
      return this.renderCard(flow2, {heading: flow2.heading ?? '', body: nothing});
    }
    const topic = this.currentTopic();
    return html`<section class="stack" aria-labelledby="flow2-heading">
      <div class="heading-row">
        <h2 id="flow2-heading" class="h2">${flow2.heading}</h2>
        ${flow2.link ? html`<a class="link" href=${safeHref(flow2.link.href)}>${flow2.link.label}</a>` : nothing}
      </div>
      <div class="topic-row flex gap-3 min-w-0 overflow-x-auto snap-x snap-mandatory @min-[40rem]:grid @min-[40rem]:grid-cols-3 @min-[40rem]:overflow-visible @min-[40rem]:snap-none @min-[64rem]:grid-cols-5" role="group" aria-label=${i18n.getMessage('Case topics')}>
        ${(flow2.topics ?? []).map(
          (item) => html`<x-2350307-dashboar-dashboard-boilerplate-toggle-card
            class="shrink-0 basis-[72%] snap-start min-w-0 @min-[40rem]:basis-auto"
            data-topic=${item.id}
            .label=${item.label}
            .eyebrow=${item.eyebrow ?? ''}
            .count=${item.count ?? null}
            .unit=${item.unit ?? ''}
            .value=${item.id}
            .pressed=${item.id === topic}
            @dbp-toggle-card:toggle=${() => this.onTopic(item.id)}
          ></x-2350307-dashboar-dashboard-boilerplate-toggle-card>`
        )}
      </div>
      ${this.renderTopicPanel(flow2)}
    </section>`;
  }

  renderOverview(overview) {
    return html`<div class="stack">
      ${this.renderEngagement(overview.engagement ?? {items: []})}
      ${this.renderFlow1(overview.flow1 ?? {tiles: []})}
      ${this.renderSources(overview.sources ?? {segments: [], table: {columns: [], rows: []}})}
      ${this.renderFlow2(overview.flow2 ?? {topics: [], panels: {}})}
    </div>`;
  }

  // Agent rows after the toolbar: search on the name, the Show select, then the Sort select.
  agentRows(agents) {
    const toolbar = agents.toolbar ?? {};
    const query = (this._agentQuery ?? toolbar.search?.value ?? '').trim().toLowerCase();
    const show = this._agentShow ?? selectValue(toolbar.selects, 'execution') ?? 'all';
    const sort = SORT_KEYS[this._agentSort ?? selectValue(toolbar.selects, 'sort')] ?? 'runs';
    const rows = (agents.rows ?? []).filter((row) => {
      if (query && !String(row.name ?? '').toLowerCase().includes(query)) return false;
      if (show === 'failed') return (row.failed ?? 0) > 0;
      if (show === 'unknown') return unknownRuns(row) > 0;
      return true;
    });
    return [...rows].sort((a, b) => (b[sort] ?? 0) - (a[sort] ?? 0));
  }

  // Tool rows after the toolbar: search on the name or the top error, then the errors-only checkbox.
  toolRows(tools) {
    const toolbar = tools.toolbar ?? {};
    const query = (this._toolQuery ?? toolbar.search?.value ?? '').trim().toLowerCase();
    const errorsOnly = this._toolErrorsOnly ?? false;
    return (tools.rows ?? []).filter((row) => {
      if (errorsOnly && !((row.errors ?? 0) > 0)) return false;
      if (!query) return true;
      return String(row.name ?? '').toLowerCase().includes(query) || String(row.err ?? '').toLowerCase().includes(query);
    });
  }

  onAgentSelect(detail) {
    if (detail?.name === 'execution') this._agentShow = detail.value;
    if (detail?.name === 'sort') this._agentSort = detail.value;
  }

  renderAgents(agents) {
    const toolbar = agents.toolbar ?? {};
    const search = toolbar.search ?? {};
    const selects = toolbar.selects ?? [];
    const rows = this.agentRows(agents);
    return this.renderCard(agents, {
      heading: agents.heading ?? '',
      description: agents.description ?? '',
      body: html`<div class="stack">
        <div class="toolbar">
          <x-2350307-dashboar-dashboard-boilerplate-search-field
            label=${search.label ?? ''}
            placeholder=${search.placeholder ?? ''}
            .value=${this._agentQuery ?? search.value ?? ''}
            @dbp-search-field:input=${(event) => {
              this._agentQuery = event.detail?.value ?? '';
            }}
          ></x-2350307-dashboar-dashboard-boilerplate-search-field>
          ${selects.map(
            (select) => html`<x-2350307-dashboar-dashboard-boilerplate-select-field
              size="sm"
              name=${select.name ?? ''}
              label=${select.label ?? ''}
              .value=${(select.name === 'execution' ? this._agentShow : select.name === 'sort' ? this._agentSort : null) ?? select.value ?? ''}
              .options=${select.options ?? []}
              @dbp-select-field:change=${(event) => this.onAgentSelect(event.detail)}
            ></x-2350307-dashboar-dashboard-boilerplate-select-field>`
          )}
        </div>
        <p class="note" role="status">${this._agentsShownText(rows.length, (agents.rows ?? []).length)}</p>
        <x-2350307-dashboar-dashboard-boilerplate-data-table
          caption=${agents.heading ?? ''}
          .columns=${agents.columns ?? []}
          .rows=${rows}
          .footer=${agents.footer ?? null}
        ></x-2350307-dashboar-dashboard-boilerplate-data-table>
      </div>`
    });
  }

  // "N of M agents shown" with both counts formatted; a total of one has its own complete message.
  _agentsShownText(shown, total) {
    return total === 1
      ? i18n.getMessage('{0} of 1 agent shown; cohort totals don’t change.', [formatValue(shown, 'integer')])
      : i18n.getMessage('{0} of {1} agents shown; cohort totals don’t change.', [formatValue(shown, 'integer'), formatValue(total, 'integer')]);
  }

  renderTools(tools) {
    const notice = tools.notice ?? null;
    const search = tools.toolbar?.search ?? {};
    const errorsOnly = this._toolErrorsOnly ?? false;
    return html`<div class="stack">
      ${notice
        ? html`<aiux-alert-message
            type=${notice.type ?? 'info'}
            alert-title=${notice.title ?? ''}
            message=${notice.message ?? ''}
          ></aiux-alert-message>`
        : nothing}
      ${this.renderCard(tools, {
        heading: tools.heading ?? '',
        body: html`<div class="stack">
          <div class="toolbar">
            <x-2350307-dashboar-dashboard-boilerplate-search-field
              label=${search.label ?? ''}
              placeholder=${search.placeholder ?? ''}
              .value=${this._toolQuery ?? search.value ?? ''}
              @dbp-search-field:input=${(event) => {
                this._toolQuery = event.detail?.value ?? '';
              }}
            ></x-2350307-dashboar-dashboard-boilerplate-search-field>
            <label class="check">
              <input
                type="checkbox"
                class="aiux-checkbox"
                .checked=${errorsOnly}
                @change=${(event) => {
                  this._toolErrorsOnly = event.target.checked;
                }}
              />
              ${i18n.getMessage('Only tools with errors')}
            </label>
          </div>
          <x-2350307-dashboar-dashboard-boilerplate-data-table
            caption=${tools.heading ?? ''}
            .columns=${tools.columns ?? []}
            .rows=${this.toolRows(tools)}
          ></x-2350307-dashboar-dashboard-boilerplate-data-table>
        </div>`
      })}
    </div>`;
  }

  renderPlaceholder(section) {
    return this.renderCard({}, {
      heading: section.heading ?? '',
      body: html`<div class="stack">
        <p class="body">${section.body}</p>
        ${section.cta ? html`<a class="link" href=${safeHref(section.cta.href)}>${section.cta.label}</a>` : nothing}
      </div>`
    });
  }

  renderPanel(tab, data) {
    switch (tab) {
      case 'agents':
        return this.renderAgents(data.agents ?? {toolbar: {}, columns: [], rows: []});
      case 'tools':
        return this.renderTools(data.tools ?? {columns: [], rows: []});
      case 'conversations':
        return this.renderPlaceholder(data.conversations ?? {});
      case 'quality':
        return this.renderPlaceholder(data.quality ?? {});
      default:
        return this.renderOverview(data.overview ?? {});
    }
  }

  render() {
    const data = this.data ?? {};
    const tab = this.currentTab();
    const tabs = (data.tabs ?? []).map((item) => ({
      id: item.id,
      label: item.count === undefined ? item.label : i18n.getMessage('{0} ({1})', [item.label, item.count])
    }));
    const activeLabel = (data.tabs ?? []).find((item) => item.id === tab)?.label ?? '';
    return html`<div class="page-root">
      <div class="page bg-base-200">
        ${this.renderHeader(data.header ?? {heading: ''})}
        ${this.renderFilters(data.filters ?? {})}
        <aiux-tab-group
          variant="bordered"
          tablist-label=${i18n.getMessage('Analytics views')}
          .activeTab=${tab}
          .tabs=${tabs}
          @aiux-tab-group:tab-change=${(event) => this.onTab(event)}
        ></aiux-tab-group>
        <div role="tabpanel" class="stack" aria-label=${activeLabel}>
          ${this.renderPanel(tab, data)}
        </div>
      </div>
    </div>`;
  }
}
