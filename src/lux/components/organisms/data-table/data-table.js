import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import {splitHighlight} from '../../shared/highlight.js';
import {safeHref} from '../../shared/url.js';
import '../../atoms/icon-button/icon-button.js';
import '../../atoms/sparkline/sparkline.js';
import '../../atoms/status-badge/status-badge.js';
import '../../molecules/record-list/record-list.js';
import '../../molecules/view-state/view-state.js';

// Focus ring for every focusable control. The platform sheet's shadow-root
// fallback has no --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

// Numeric and date columns start descending on first click; text columns ascend.
const DESCENDING_FIRST = new Set(['number', 'datetime']);

// Columns whose values must stay on one line.
const NOWRAP_TYPES = new Set(['datetime', 'mono']);

// Minimum table width when none is given.
const DEFAULT_MIN_WIDTH = 760;

function isRecord(value) {
  return Boolean(value) && typeof value === 'object';
}

function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

// Badge lookup: badgeMap is keyed by the raw value. Own keys only, so `constructor` cannot match.
function badgeFor(column, value) {
  if (!hasValue(value)) return {tone: 'neutral', label: '—'};
  const map = isRecord(column.badgeMap) ? column.badgeMap : {};
  if (Object.hasOwn(map, String(value))) return map[String(value)];
  return {tone: 'neutral', label: String(value)};
}

// A link or text column's badgeKey badge, only when the row's value has its own entry in badgeMap.
function ownBadge(column, row) {
  if (!column.badgeKey) return null;
  const map = isRecord(column.badgeMap) ? column.badgeMap : {};
  const key = String(row[column.badgeKey]);
  return Object.hasOwn(map, key) ? map[key] : null;
}

// Number cells. A column `digits` fixes the decimals, so a percent shows "89.0%" for digits 1.
function formatNumber(column, value) {
  const digits = Number.isInteger(column.digits) && column.digits >= 0 ? column.digits : undefined;
  return formatValue(value, column.format ?? 'number', digits === undefined ? undefined : {digits});
}

// Display text for a value in a column. Missing values render as an em dash.
function formatCell(column, value) {
  switch (column.type) {
    case 'number':
      return formatNumber(column, value);
    case 'datetime':
      return formatValue(value, 'datetime');
    case 'badge':
      return badgeFor(column, value).label;
    default:
      return hasValue(value) ? String(value) : '—';
  }
}

// Sort key for one row. Null sorts last whatever the direction.
function sortValue(column, row) {
  const value = row[column.key];
  if (!hasValue(value)) return null;
  if (column.type === 'number') {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const parsed = Number.parseFloat(String(value).replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (column.type === 'datetime') {
    const time = Date.parse(String(value));
    return Number.isNaN(time) ? null : time;
  }
  if (column.type === 'badge' && typeof value === 'number') return value;
  return String(value);
}

function compareValues(left, right) {
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), undefined, {numeric: true, sensitivity: 'base'});
}

// The direction of a column's first click: its firstDir, else the type's default.
function firstDirection(column) {
  if (column.firstDir === 'asc' || column.firstDir === 'desc') return column.firstDir;
  return DESCENDING_FIRST.has(column.type) ? 'desc' : 'asc';
}

// A trend that ends below where it started is drawn muted.
function trendTone(values) {
  const numbers = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
  return numbers.length > 1 && numbers.at(-1) < numbers[0] ? 'muted' : 'series-1';
}

function isEndAligned(column) {
  return column.align === 'end' || (column.align !== 'start' && column.type === 'number');
}

function hideClass(column) {
  if (column.hideBelow === 'tablet') return 'hide-tablet';
  if (column.hideBelow === 'desktop') return 'hide-desktop';
  return '';
}

/**
 * Presentational data table. Renders typed cells (text, number, badge, link,
 * mono, datetime, trend, actions) with sortable headers, row selection,
 * row actions and a footer. Below 34rem the table can swap to a record-list
 * when mobile-layout is "list". Sorting, selection, row actions and retry emit
 * events; the page owns the data.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-data-table')
export default class DataTable extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Columns: key, label, type, format, digits, sortable, align, width, truncate, hideBelow, rowHeader, badgeMap, badgeKey, linkKey, captionKey, firstDir')})
  columns = [];

  @property({type: Array, description: i18n.getMessage('Rows: each has an id and one value per column key')})
  rows = [];

  @property({type: Object, description: i18n.getMessage('Current sort as {key, dir}, dir asc or desc; null for none')})
  sort = null;

  @property({type: String, attribute: 'sort-mode', description: i18n.getMessage('client sorts the rows itself; server only emits sort-change')})
  sortMode = 'client';

  @property({type: Boolean, description: i18n.getMessage('Rows can be selected by click or Enter')})
  selectable = false;

  @property({type: String, attribute: 'selected-id', description: i18n.getMessage('Id of the selected row')})
  selectedId = '';

  @property({type: String, description: i18n.getMessage('Row density: comfortable or compact')})
  density = 'comfortable';

  @property({type: Boolean, description: i18n.getMessage('Stripe alternate rows')})
  zebra = false;

  @property({type: String, description: i18n.getMessage('Accessible name of the table (visually hidden)')})
  caption = '';

  @property({type: Object, description: i18n.getMessage('Totals row keyed like the rows; null for none')})
  footer = null;

  @property({type: Array, attribute: 'row-actions', description: i18n.getMessage('Row actions: id, label, icon, optional tone error')})
  rowActions = [];

  @property({type: String, description: i18n.getMessage('Text to mark in text cells; the first match in each is highlighted')})
  highlight = '';

  @property({type: String, attribute: 'mobile-layout', description: i18n.getMessage('Below 34rem: scroll keeps the table, list shows record rows')})
  mobileLayout = 'scroll';

  @property({type: Object, attribute: 'mobile-list', description: i18n.getMessage('List rows: titleKey, lineKeys, leading, badgeKey, trailing, statsKeys, trendKey')})
  mobileList = null;

  @property({type: Number, attribute: 'min-width', description: i18n.getMessage('Minimum table width in px before the table scrolls')})
  minWidth = DEFAULT_MIN_WIDTH;

  @property({type: String, attribute: 'empty-heading', description: i18n.getMessage('Heading for the empty state; a default is used when empty')})
  emptyHeading = '';

  @property({type: String, attribute: 'empty-body', description: i18n.getMessage('Supporting text for the empty state')})
  emptyBody = '';

  @property({type: String, attribute: 'empty-action-label', description: i18n.getMessage('Label of the empty-state action; empty hides it')})
  emptyActionLabel = '';

  @property({type: String, description: i18n.getMessage('Data state: ready, loading or error')})
  state = 'ready';

  // Table element the row-click listener is attached to (attached once per table element).
  boundTable = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* The container is the inner wrap, so the table-layout queries below find one inside the shadow root.
       The fallback keeps the host from collapsing in a shrink-to-fit parent. */
    .wrap {
      min-width: 0;
      max-width: 100%;
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
    }
    .table-view {
      min-width: 0;
      max-width: 100%;
    }
    /* The scroll region is the only horizontal scroller; the page never scrolls sideways. */
    .scroll {
      max-width: 100%;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      overflow-wrap: break-word;
    }
    .nowrap {
      white-space: nowrap;
    }
    .end {
      text-align: end;
    }
    .lux-sort {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      max-width: 100%;
      min-height: 24px;
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: inherit;
      cursor: pointer;
    }
    th.end .lux-sort {
      justify-content: flex-end;
    }
    .sort-ind {
      color: var(--color-text-tertiary);
    }
    th[aria-sort]:not([aria-sort='none']) .sort-ind {
      color: var(--color-primary);
    }
    tr.is-selected > * {
      background-color: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
    }
    /* Non-colour marker for the selected row: a 3px bar on the leading edge of its first cell. */
    tr.is-selected > :first-child {
      position: relative;
    }
    tr.is-selected > :first-child::before {
      content: '';
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      width: 3px;
      background: var(--color-primary);
    }
    .row-select {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      width: 100%;
      min-height: 24px;
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: inherit;
      cursor: pointer;
    }
    tr.is-selected .row-select {
      font-weight: 600;
    }
    .cell-link {
      display: inline-flex;
      align-items: center;
      min-width: 0;
      max-width: 100%;
      min-height: 24px;
      white-space: nowrap;
      color: var(--color-text-primary);
      font-weight: 600;
      text-decoration: none;
    }
    .cell-link:hover {
      text-decoration: underline;
    }
    .truncate {
      display: block;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    /* End-aligned cells keep the badge or caption on the value's line, right-aligned, instead of wrapping under it. */
    td.end .meta {
      display: inline-flex;
      flex-wrap: nowrap;
      justify-content: flex-end;
      vertical-align: middle;
      margin-inline-start: 6px;
    }
    .caption {
      display: block;
      font-size: 12px;
      line-height: 16px;
      font-weight: 400;
      color: var(--color-text-tertiary);
      overflow-wrap: break-word;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      color: var(--color-text-secondary);
    }
    .trend {
      --dbp-sparkline-height: 1.5rem;
      display: block;
      width: 80px;
      max-width: 100%;
    }
    .actions {
      white-space: nowrap;
    }
    .action-btn + .action-btn {
      margin-inline-start: 4px;
    }
    /* Row headers read as labels: medium weight, start aligned (numeric columns keep .end). */
    tbody th {
      font-weight: 500;
      text-align: start;
    }
    th {
      text-align: start;
    }
    /* Compact density: 13px body text and a medium-weight link so words do not run together. */
    table.compact {
      font-size: 13px;
    }
    table.compact .cell-link {
      font-weight: 500;
    }
    tfoot th,
    tfoot td {
      border-top: 1px solid var(--color-border-subtle);
      color: var(--color-text-primary);
      font-weight: 600;
    }
    mark {
      border-radius: 2px;
      background: color-mix(in oklab, var(--color-primary) 22%, transparent);
      color: var(--color-text-primary);
    }
    .list-view {
      display: none;
    }
    /* Columns hidden below a width: tablet is below 40rem, desktop below 64rem of the component. */
    @container (max-width: 39.99rem) {
      .hide-tablet {
        display: none;
      }
    }
    /* The record list replaces the table below 34rem of the component. A 696px tablet card (about 606px) keeps the table. */
    @container (max-width: 33.99rem) {
      .list-view {
        display: block;
      }
      .table-view.swap {
        display: none;
      }
    }
    /* Touch targets follow the viewport, not the table width, so a narrow wrapper on desktop keeps desktop heights. */
    @media (max-width: 39.99rem) {
      .lux-sort,
      .row-select,
      .cell-link {
        min-height: 44px;
      }
    }
    @container (max-width: 63.99rem) {
      .hide-desktop {
        display: none;
      }
    }
    @media (forced-colors: active) {
      mark {
        background: Mark;
        color: MarkText;
      }
      .sort-ind {
        forced-color-adjust: none;
        color: CanvasText;
      }
      tr.is-selected > * {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
      }
      tr.is-selected > :first-child::before {
        forced-color-adjust: none;
        background: SelectedItemText;
      }
      .lux-sort:focus-visible,
      .row-select:focus-visible,
      .cell-link:focus-visible,
      .scroll:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  updated() {
    // Row clicks are handled once on the table, so a click anywhere in a selectable row selects it.
    const table = this.renderRoot.querySelector('table');
    if (table && table !== this.boundTable) {
      table.addEventListener('click', (event) => this.onTableClick(event));
      this.boundTable = table;
    }
  }

  columnList() {
    return (Array.isArray(this.columns) ? this.columns : []).filter((column) => isRecord(column) && column.key);
  }

  actionList() {
    return (Array.isArray(this.rowActions) ? this.rowActions : []).filter((action) => isRecord(action) && action.id);
  }

  sortColumn() {
    if (!isRecord(this.sort)) return null;
    return this.columnList().find((column) => column.key === this.sort.key && column.sortable) ?? null;
  }

  // Rows in display order. Client mode sorts a copy; server mode keeps the host's order.
  sortedRows() {
    const rows = (Array.isArray(this.rows) ? this.rows : []).filter(isRecord);
    const column = this.sortColumn();
    if (!column || this.sortMode === 'server') return rows;
    const direction = this.sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((left, right) => {
      const a = sortValue(column, left);
      const b = sortValue(column, right);
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return compareValues(a, b) * direction;
    });
  }

  onSort(column) {
    const active = isRecord(this.sort) && this.sort.key === column.key;
    let dir = firstDirection(column);
    if (active) dir = this.sort.dir === 'asc' ? 'desc' : 'asc';
    const next = {key: column.key, dir};
    // Client sort updates the table itself; server sort waits for the host's new sort property.
    if (this.sortMode !== 'server') this.sort = next;
    emit(this, 'dbp-data-table:sort-change', next);
  }

  selectRow(id) {
    if (!this.selectable) return;
    this.selectedId = id;
    emit(this, 'dbp-data-table:row-select', {id});
  }

  onTableClick(event) {
    if (!this.selectable || !(event.target instanceof Element)) return;
    // A row action inside the row is not a selection.
    if (event.composedPath().some((node) => node instanceof Element && node.classList.contains('action-btn'))) return;
    const row = event.target.closest('tbody tr');
    if (!row?.dataset.id) return;
    this.selectRow(row.dataset.id);
    // A click on plain cell content leaves focus on the scroll region; move it to the row's selector so focus follows
    // the selection. Clicks on links or other controls keep their own focus, and an active text selection is kept.
    // Only controls inside the row count: the table's scroll region is itself focusable.
    const control = event.target.closest('a, button, input, select, textarea, [tabindex]');
    const onControl = Boolean(control && row.contains(control));
    const selection = this.shadowRoot?.getSelection?.() ?? document.getSelection();
    const selecting = Boolean(selection && !selection.isCollapsed);
    if (!onControl && !selecting) {
      row.querySelector('.row-select')?.focus({preventScroll: true});
    }
  }

  onEmptyAction() {
    emit(this, 'dbp-data-table:empty-action', {});
  }

  onRetry() {
    emit(this, 'dbp-data-table:retry', {});
  }

  highlighted(text) {
    return splitHighlight(text, this.highlight).map((part) => (part.hit ? html`<mark>${part.text}</mark>` : part.text));
  }

  // `truncate` is a pixel cap, or `true` for the default cap. The cap sits on the inner block: max-width on a td is ignored
  // by table layout, and a percentage cap has no basis while the table sizes its columns.
  truncated(column, text, content) {
    const cap = column.truncate === true ? 240 : Number(column.truncate);
    if (!Number.isFinite(cap) || cap <= 0) return content;
    return html`<span class="truncate" style=${styleMap({maxWidth: `${cap}px`})} title=${text}>${content}</span>`;
  }

  // The cell's visible content for its type. `asText` drops links inside a selectable row's button.
  cellBody(column, row, rowLabel, asText) {
    const value = row[column.key];
    const text = formatCell(column, value);
    switch (column.type) {
      case 'badge': {
        const {tone, label} = badgeFor(column, value);
        return html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${tone} label=${label} size="sm"></x-2350307-dashboar-dashboard-boilerplate-status-badge>`;
      }
      case 'trend': {
        if (!Array.isArray(value) || value.length === 0) return '—';
        return html`<x-2350307-dashboar-dashboard-boilerplate-sparkline class="trend" .values=${value} .tone=${trendTone(value)} .label=${i18n.getMessage('Trend for {0}', [rowLabel])}></x-2350307-dashboar-dashboard-boilerplate-sparkline>`;
      }
      case 'link': {
        const href = asText ? '' : safeHref(row[column.linkKey]);
        const content = this.truncated(column, text, this.highlighted(text));
        if (!href) return content;
        return html`<a class="cell-link ${FOCUS_RING}" href=${href}>${content}</a>`;
      }
      case 'mono':
        return html`<span class="mono">${this.truncated(column, text, text)}</span>`;
      case 'text':
        return this.truncated(column, text, this.highlighted(text));
      default:
        return this.truncated(column, text, text);
    }
  }

  // Caption and badgeKey badge sit beside the title, outside the row-select button, so the button's name is the title.
  renderMeta(column, row) {
    const caption = column.captionKey && hasValue(row[column.captionKey])
      ? html`<span class="caption">${row[column.captionKey]}</span>`
      : nothing;
    const flag = ownBadge(column, row);
    const badge = flag
      ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${flag.tone} label=${flag.label} size="sm"></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
      : nothing;
    if (caption === nothing && badge === nothing) return nothing;
    return html`<span class="meta">${caption}${badge}</span>`;
  }

  renderCell(column, row, rowLabel, selectedRow, first) {
    if (column.type === 'actions') {
      return html`<td class="end actions">${this.renderActions(String(row.id), rowLabel)}</td>`;
    }
    const classes = [isEndAligned(column) ? 'end' : '', hideClass(column), NOWRAP_TYPES.has(column.type) ? 'nowrap' : '']
      .filter(Boolean)
      .join(' ');
    const selectable = this.selectable && first;
    const body = this.cellBody(column, row, rowLabel, selectable);
    const title = selectable
      ? html`<button type="button" class="row-select ${FOCUS_RING}" aria-pressed=${selectedRow ? 'true' : 'false'}>${body}</button>`
      : body;
    const content = html`${title}${this.renderMeta(column, row)}`;
    return column.rowHeader
      ? html`<th scope="row" class=${classes}>${content}</th>`
      : html`<td class=${classes}>${content}</td>`;
  }

  renderActions(id, rowLabel) {
    return this.actionList().map(
      (action) => html`<x-2350307-dashboar-dashboard-boilerplate-icon-button
        class="action-btn"
        .icon=${action.icon ?? ''}
        .label=${i18n.getMessage('{0} {1}', [action.label ?? '', rowLabel])}
        .variant=${action.tone === 'error' ? 'ghost-error' : 'ghost'}
        @dbp-icon-button:click=${() => emit(this, 'dbp-data-table:row-action', {id, action: action.id})}
      ></x-2350307-dashboar-dashboard-boilerplate-icon-button>`
    );
  }

  renderHeader(column) {
    const classes = [isEndAligned(column) ? 'end' : '', hideClass(column)].filter(Boolean).join(' ');
    const widthStyle = Number.isFinite(column.width) && column.width > 0 ? {minWidth: `${column.width}px`} : {};
    if (!column.sortable || column.type === 'actions') {
      return html`<th scope="col" class=${classes} style=${styleMap(widthStyle)}>${column.label ?? ''}</th>`;
    }
    const active = isRecord(this.sort) && this.sort.key === column.key ? this.sort.dir : '';
    const ariaSort = active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : 'none';
    const indicator = active === 'asc' ? '↑' : active === 'desc' ? '↓' : '↕';
    return html`<th scope="col" class=${classes} style=${styleMap(widthStyle)} aria-sort=${ariaSort}>
      <button type="button" class="lux-sort ${FOCUS_RING}" @click=${() => this.onSort(column)}>${column.label ?? ''}<span class="sort-ind" aria-hidden="true">${indicator}</span></button>
    </th>`;
  }

  renderRow(row, columns) {
    const id = String(row.id);
    const selected = this.selectable && id === String(this.selectedId);
    const rowLabel = this.rowLabel(row);
    const hasActionsColumn = columns.some((column) => column.type === 'actions');
    return html`<tr class=${selected ? 'is-selected' : nothing} data-id=${id}>
      ${columns.map((column, index) => this.renderCell(column, row, rowLabel, selected, index === 0))}
      ${!hasActionsColumn && this.actionList().length ? html`<td class="end actions">${this.renderActions(id, rowLabel)}</td>` : nothing}
    </tr>`;
  }

  rowLabel(row) {
    const first = this.columnList()[0];
    return first ? formatCell(first, row[first.key]) : '';
  }

  renderFooter(columns) {
    if (!isRecord(this.footer)) return nothing;
    const cells = columns.map((column) => {
      const value = this.footer[column.key];
      const text = value === undefined ? '' : formatCell(column, value);
      const classes = [isEndAligned(column) ? 'end' : '', hideClass(column)].filter(Boolean).join(' ');
      return column.rowHeader
        ? html`<th scope="row" class=${classes}>${text}</th>`
        : html`<td class=${classes}>${text}</td>`;
    });
    const hasActionsColumn = columns.some((column) => column.type === 'actions');
    return html`<tfoot><tr>${cells}${!hasActionsColumn && this.actionList().length ? html`<td></td>` : nothing}</tr></tfoot>`;
  }

  renderTable(rows, columns) {
    const minWidth = Number.isFinite(this.minWidth) && this.minWidth > 0 ? this.minWidth : DEFAULT_MIN_WIDTH;
    const tableClass = ['aiux-table', this.density === 'compact' ? 'aiux-table-sm compact' : '', this.zebra ? 'aiux-table-zebra' : '']
      .filter(Boolean)
      .join(' ');
    const hasActionsColumn = columns.some((column) => column.type === 'actions');
    const actionHeader = !hasActionsColumn && this.actionList().length
      ? html`<th scope="col" class="end">${i18n.getMessage('Actions')}</th>`
      : nothing;
    // The region must take keyboard focus so its horizontal scroll can be reached (WCAG 2.1.1, reflow exception).
    // eslint-disable-next-line @servicenow/aiux-a11y/no-noninteractive-tabindex -- scroll region, labelled by the caption; focusable by design
    return html`<div class="scroll ${FOCUS_RING}" role="region" tabindex="0" aria-labelledby="caption">
      <table class=${tableClass} style=${styleMap({minWidth: `${minWidth}px`})}>
        <caption id="caption" class="sr-only">${this.caption}</caption>
        <thead><tr>${columns.map((column) => this.renderHeader(column))}${actionHeader}</tr></thead>
        <tbody>${rows.map((row) => this.renderRow(row, columns))}</tbody>
        ${this.renderFooter(columns)}
      </table>
    </div>`;
  }

  mobileConfig() {
    const config = isRecord(this.mobileList) ? this.mobileList : {};
    const first = this.columnList()[0];
    return {
      titleKey: config.titleKey ?? first?.key,
      lineKeys: Array.isArray(config.lineKeys) ? config.lineKeys : [],
      leading: config.leading ?? 'none',
      badgeKey: config.badgeKey ?? '',
      trailing: config.trailing ?? 'chevron',
      statsKeys: Array.isArray(config.statsKeys) ? config.statsKeys : [],
      trendKey: config.trendKey ?? ''
    };
  }

  // Maps one row onto the record-list item shape; values are formatted here.
  mobileItem(row, config) {
    const columns = this.columnList();
    const column = (key) => columns.find((candidate) => candidate.key === key);
    const titleColumn = column(config.titleKey);
    const title = titleColumn ? formatCell(titleColumn, row[titleColumn.key]) : '';
    const href = titleColumn?.type === 'link' ? safeHref(row[titleColumn.linkKey]) : '';
    // The title column's caption (for example an id line) comes first, then the configured lines.
    const caption = titleColumn?.captionKey && hasValue(row[titleColumn.captionKey]) ? [String(row[titleColumn.captionKey])] : [];
    const lines = [
      ...caption,
      ...config.lineKeys
        .map((key) => column(key))
        .filter((candidate) => candidate && hasValue(row[candidate.key]))
        .map((candidate) => formatCell(candidate, row[candidate.key]))
    ];
    const badgeColumn = column(config.badgeKey);
    const badge = badgeColumn ? badgeFor(badgeColumn, row[badgeColumn.key]) : undefined;
    const stats = config.statsKeys
      .map((key) => column(key))
      .filter(Boolean)
      .map((candidate) => ({label: candidate.label ?? '', valueText: formatCell(candidate, row[candidate.key])}));
    const trend = config.trendKey && Array.isArray(row[config.trendKey]) ? row[config.trendKey] : undefined;
    return {id: String(row.id), title, href, lines, tone: badge?.tone ?? 'neutral', badge, stats, trend};
  }

  renderMobile(rows) {
    const config = this.mobileConfig();
    const actions = this.actionList();
    const trailing = config.trailing === 'action' && actions.length ? 'action' : config.trailing;
    const actionLabel = trailing === 'action' ? actions[0].label ?? '' : '';
    return html`<div class="list-view">
      <x-2350307-dashboar-dashboard-boilerplate-record-list
        .items=${rows.map((row) => this.mobileItem(row, config))}
        leading=${config.leading}
        trailing=${trailing}
        action-label=${actionLabel}
        highlight=${this.highlight}
        label=${this.caption}
        .selectable=${this.selectable}
        @dbp-record-list:select=${(event) => this.selectRow(event.detail.id)}
        @dbp-record-list:action=${(event) => {
          if (actions.length) emit(this, 'dbp-data-table:row-action', {id: event.detail.id, action: actions[0].id});
        }}
      ></x-2350307-dashboar-dashboard-boilerplate-record-list>
    </div>`;
  }

  render() {
    if (this.state === 'loading') {
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state state="loading"></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    if (this.state === 'error') {
      // The inner view-state action is stopped here so hosts see only dbp-data-table:retry.
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state
        state="error"
        @dbp-view-state:action=${(event) => {
          event.stopPropagation();
          this.onRetry();
        }}
      ></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    const columns = this.columnList();
    const rows = this.sortedRows();
    if (rows.length === 0 || columns.length === 0) {
      return html`<x-2350307-dashboar-dashboard-boilerplate-view-state
        state="empty"
        heading=${this.emptyHeading}
        body=${this.emptyBody}
        action-label=${this.emptyActionLabel}
        @dbp-view-state:action=${(event) => {
          event.stopPropagation();
          this.onEmptyAction();
        }}
      ></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    }
    const swap = this.mobileLayout === 'list';
    return html`<div class="wrap">
      <div class="table-view ${swap ? 'swap' : ''}">${this.renderTable(rows, columns)}</div>
      ${swap ? this.renderMobile(rows) : nothing}
    </div>`;
  }
}
