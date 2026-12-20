import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../molecules/page-header/page-header.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/toggle-card/toggle-card.js';
import '../../molecules/kpi-tile/kpi-tile.js';
import '../../molecules/search-field/search-field.js';
import '../../molecules/pagination/pagination.js';
import '../../molecules/view-state/view-state.js';
import '../../organisms/data-table/data-table.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for every focusable control in this template (conventions: explicit form).
const FOCUS_RING =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

// The search field's tag: Clear filters moves focus into its input (the control that shows the cleared text).
const SEARCH_FIELD_TAG = 'x-2350307-dashboar-dashboard-boilerplate-search-field';

// Search waits this long after the last keystroke before it emits.
const SEARCH_DEBOUNCE_MS = 400;

const DEFAULT_SORT = {key: 'created', dir: 'desc'};

// Columns of the log table; the host sorts (sort-mode server). Long text truncates with the full text in title.
function logColumns() {
  return [
    {key: 'created', label: i18n.getMessage('Created'), type: 'mono', sortable: true, firstDir: 'desc', width: 170, rowHeader: true},
    {key: 'level', label: i18n.getMessage('Level'), type: 'badge', sortable: true, firstDir: 'desc', width: 110},
    {key: 'module', label: i18n.getMessage('Module'), type: 'text', width: 170, truncate: 160},
    {key: 'method', label: i18n.getMessage('Method'), type: 'text', width: 170, truncate: 160},
    {key: 'message', label: i18n.getMessage('Message'), type: 'text', sortable: true, truncate: 480}
  ];
}

/**
 * Application log page: header with refresh, level cards (press again to clear),
 * telemetry tiles, and the message table with search, sort and pagination.
 *
 * `data` (Object) is the page's data. The host owns the rows, counts, sort and page
 * and answers each event with new data; the template owns the level selection and
 * search text, which it shows as the user changes them. Events: `dbp-logs:level-change`
 * `{level}`, `:search` `{query}`, `:sort-change` `{key, dir}`, `:page-change` `{page}`,
 * `:refresh` `{}`.
 *
 * @typedef {Object} LogsTemplateData
 * @property {{eyebrow: string, title: string, lead: string}} header Page header
 * @property {string | null} [level] Level value applied by the host (`Information`, ...); null for all
 * @property {string} [query] Search text applied by the host; it also highlights matches
 * @property {{state?: 'ready'|'loading'|'error', period?: string, items: Array<{value: string, label: string, tone?: string, badgeTone?: string, count: number}>}} levels
 *   Level cards. `tone` colours the dot ('' for none); `badgeTone` colours the level badge in the table.
 *   `period` is the translated period in the heading, "Levels · {period}" (for example "today"); omit it for a plain "Levels" heading.
 * @property {{state?: 'ready'|'loading'|'error', cacheMinutes?: number, items: Array<{label: string, value?: number|null, format?: string, valueText?: string, valueTone?: string, sub?: string}>}} telemetry
 *   Telemetry tiles, as kpi-tile takes them. `cacheMinutes` is the cache age in the heading, "Telemetry · cached {n} min"; omit it for a plain "Telemetry" heading.
 * @property {{state?: 'ready'|'loading'|'error', title: string, total: number, rows: Array<Object>, sort?: {key: string, dir: string}, page?: number, pageCount?: number, pageSize?: number, emptyHeading?: string, emptyBody?: string}} table
 *   The message table. `rows` have `id`, `created`, `level` (a level value), `module`, `method`, `message`.
 *   `total` is the count of all messages; `rows` are the current page. An error state shows a retry that emits `dbp-logs:refresh`.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-logs-template')
export default class LogsTemplate extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Logs data: header, levels, telemetry and table; see the typedef in logs-template.js')})
  data = {};

  @state() _level = null;

  @state() _query = '';

  @state() _sort = DEFAULT_SORT;

  @state() _page = 1;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
    }
    /* The size container is an inner wrapper, so the host keeps its own layout box. */
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    /* Touch targets: 44px tall below a 40rem viewport. */
    @media (max-width: 39.99rem) {
      .btn-target {
        min-height: 44px;
      }
    }
  `;

  willUpdate(changed) {
    if (changed.has('data')) {
      this._level = this.data?.level ?? null;
      this._query = this.data?.query ?? '';
      this._sort = this.data?.table?.sort ?? DEFAULT_SORT;
      this._page = this.data?.table?.page ?? 1;
    }
  }

  // Joins a label and a data value with the middle dot; a missing value leaves the label alone.
  _caption(label, detail) {
    return detail === null || detail === undefined || detail === ''
      ? label
      : i18n.getMessage('{0} · {1}', [label, detail]);
  }

  _onLevel(event) {
    const level = event.detail.pressed ? event.detail.value : null;
    this._level = level;
    emit(this, 'dbp-logs:level-change', {level});
  }

  _onSearch(event) {
    const query = event.detail.value ?? '';
    if (query === this._query) return;
    this._query = query;
    emit(this, 'dbp-logs:search', {query});
  }

  // Clears the level and the search text; each change emits only if it changed something. Clear filters removes
  // the button that had focus (toolbar or empty table), so focus moves to the search box, which shows the cleared text.
  _clearFilters() {
    if (this._level !== null) {
      this._level = null;
      emit(this, 'dbp-logs:level-change', {level: null});
    }
    if (this._query !== '') {
      this._query = '';
      emit(this, 'dbp-logs:search', {query: ''});
    }
    this.renderRoot.querySelector(SEARCH_FIELD_TAG)?.shadowRoot?.querySelector('input')?.focus();
  }

  _onSort(event) {
    this._sort = {key: event.detail.key, dir: event.detail.dir};
    emit(this, 'dbp-logs:sort-change', {key: event.detail.key, dir: event.detail.dir});
  }

  _onPage(event) {
    this._page = event.detail.page;
    emit(this, 'dbp-logs:page-change', {page: event.detail.page});
  }

  _onRefresh() {
    emit(this, 'dbp-logs:refresh', {});
  }

  // A section shows its loading or error state in place of its content.
  _section(section, content) {
    const sectionState = section?.state ?? 'ready';
    if (sectionState === 'loading' || sectionState === 'error') {
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state state=${sectionState}></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    return content;
  }

  _levels(section) {
    const items = Array.isArray(section?.items) ? section.items : [];
    return html`<div role="group" aria-label=${i18n.getMessage('Levels')} class="grid grid-cols-2 gap-3 @min-[40rem]:grid-cols-4">
      ${items.map(
        (item) => html`<x-2350307-dashboar-dashboard-boilerplate-toggle-card
          label=${item.label}
          value=${item.value}
          tone=${item.tone ?? ''}
          format="integer"
          .count=${item.count}
          .pressed=${this._level === item.value}
          @dbp-toggle-card:toggle=${(event) => this._onLevel(event)}
        ></x-2350307-dashboar-dashboard-boilerplate-toggle-card>`
      )}
    </div>`;
  }

  // "cached {n} min" from the data's cache age; null when the page gives none.
  _cacheText(section) {
    const minutes = section?.cacheMinutes;
    return typeof minutes === 'number' && Number.isFinite(minutes) ? i18n.getMessage('cached {0} min', [formatValue(minutes, 'integer')]) : null;
  }

  _telemetry(section) {
    const items = Array.isArray(section?.items) ? section.items : [];
    return html`<div class="grid grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[64rem]:grid-cols-1">
      ${items.map(
        (item) => html`<x-2350307-dashboar-dashboard-boilerplate-kpi-tile
          size="compact"
          .label=${item.label}
          .value=${item.value ?? null}
          .format=${item.format ?? 'number'}
          .valueText=${item.valueText ?? ''}
          .valueTone=${item.valueTone ?? ''}
          .sub=${item.sub ?? ''}
        ></x-2350307-dashboar-dashboard-boilerplate-kpi-tile>`
      )}
    </div>`;
  }

  _toolbar(table, rows) {
    const filtered = Boolean(this._level || this._query);
    const total = table.total ?? rows.length;
    const countText = filtered
      ? i18n.getMessage('{0} matching on this page', [formatValue(rows.length, 'integer')])
      : total === 1
        ? i18n.getMessage('1 message')
        : i18n.getMessage('{0} messages', [formatValue(total, 'integer')]);
    return html`<div class="flex flex-wrap items-center gap-3 border-b border-[var(--color-border-subtle)] px-4 py-3">
      <div class="min-w-0 flex-1 basis-[260px] @min-[40rem]:max-w-[420px]">
        <x-2350307-dashboar-dashboard-boilerplate-search-field
          label=${i18n.getMessage('Filter messages')}
          label-hidden
          placeholder=${i18n.getMessage('Filter messages…')}
          .value=${this._query}
          .debounce=${SEARCH_DEBOUNCE_MS}
          maxlength="200"
          size="sm"
          @dbp-search-field:input=${(event) => this._onSearch(event)}
        ></x-2350307-dashboar-dashboard-boilerplate-search-field>
      </div>
      ${['loading', 'error'].includes(table.state)
        ? nothing
        : html`<span class="text-[13px] text-text-secondary" role="status">${countText}</span>`}
      ${filtered
        ? html`<button
            type="button"
            class="aiux-btn aiux-btn-link aiux-btn-xs btn-target ${FOCUS_RING}"
            @click=${() => this._clearFilters()}
          >${i18n.getMessage('Clear filters')}</button>`
        : nothing}
    </div>`;
  }

  _table(table) {
    const rows = Array.isArray(table.rows) ? table.rows : [];
    const filtered = Boolean(this._level || this._query);
    const levelBadges = Object.fromEntries(
      (Array.isArray(this.data?.levels?.items) ? this.data.levels.items : []).map((item) => [
        item.value,
        {tone: item.badgeTone ?? 'neutral', label: item.label}
      ])
    );
    const columns = logColumns().map((column) => (column.key === 'level' ? {...column, badgeMap: levelBadges} : column));
    return html`${this._toolbar(table, rows)}
      <x-2350307-dashboar-dashboard-boilerplate-data-table
        .columns=${columns}
        .rows=${rows}
        .sort=${this._sort}
        .highlight=${this._query}
        sort-mode="server"
        .mobileList=${{titleKey: 'created', lineKeys: ['module', 'method', 'message'], badgeKey: 'level', leading: 'badge', trailing: 'none'}}
        mobile-layout="list"
        caption=${i18n.getMessage('Application log messages')}
        .minWidth=${900}
        state=${table.state ?? 'ready'}
        empty-heading=${table.emptyHeading ?? ''}
        empty-body=${table.emptyBody ?? ''}
        empty-action-label=${filtered ? i18n.getMessage('Clear filters') : ''}
        @dbp-data-table:sort-change=${(event) => this._onSort(event)}
        @dbp-data-table:empty-action=${() => this._clearFilters()}
        @dbp-data-table:retry=${() => this._onRefresh()}
      ></x-2350307-dashboar-dashboard-boilerplate-data-table>`;
  }

  _pagination(table) {
    const pageCount = table.pageCount ?? 1;
    const pageSize = table.pageSize ?? 100;
    return html`<x-2350307-dashboar-dashboard-boilerplate-pagination
      mode="numbered"
      .page=${this._page}
      .pageCount=${pageCount}
      .pageSize=${pageSize}
      summary=${i18n.getMessage('Page {0} of {1} · {2} per page', [formatValue(this._page, 'integer'), formatValue(pageCount, 'integer'), formatValue(pageSize, 'integer')])}
      @dbp-pagination:page-change=${(event) => this._onPage(event)}
    ></x-2350307-dashboar-dashboard-boilerplate-pagination>`;
  }

  render() {
    const data = this.data ?? {};
    const header = data.header ?? {};
    const table = data.table ?? {rows: [], total: 0};
    return html`
      <div class="root">
        <div class="flex min-h-dvh flex-col gap-6 bg-base-200 p-4 @min-[40rem]:p-6 @min-[64rem]:p-8">
        <x-2350307-dashboar-dashboard-boilerplate-page-header
          eyebrow=${header.eyebrow ?? ''}
          heading=${header.title ?? ''}
          lead=${header.lead ?? ''}
        >
          <button
            slot="actions"
            type="button"
            class="aiux-btn btn-target ${FOCUS_RING}"
            @click=${() => this._onRefresh()}
          >${icon({name: 'arrow-clockwise', size: 'sm'})}${i18n.getMessage('Refresh')}</button>
        </x-2350307-dashboar-dashboard-boilerplate-page-header>
        <div class="grid gap-6 @min-[64rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section class="flex min-w-0 flex-col gap-2" aria-labelledby="levels-heading">
            <h2 id="levels-heading" class="text-xs font-semibold uppercase tracking-wide text-text-secondary">${this._caption(i18n.getMessage('Levels'), data.levels?.period)}</h2>
            ${this._section(data.levels, this._levels(data.levels))}
          </section>
          <section class="flex min-w-0 flex-col gap-2" aria-labelledby="telemetry-heading">
            <h2 id="telemetry-heading" class="text-xs font-semibold uppercase tracking-wide text-text-secondary">${this._caption(i18n.getMessage('Telemetry'), this._cacheText(data.telemetry))}</h2>
            ${this._section(data.telemetry, this._telemetry(data.telemetry))}
          </section>
        </div>
        <x-2350307-dashboar-dashboard-boilerplate-section-card
          heading=${table.title ?? ''}
          heading-level="2"
          compact
        >${this._table(table)}<div slot="footer" class="border-t border-[var(--color-border-subtle)] px-4 py-3">${this._pagination(table)}</div></x-2350307-dashboar-dashboard-boilerplate-section-card>
        </div>
      </div>`;
  }
}
