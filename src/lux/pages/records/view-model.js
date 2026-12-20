// Maps the Records service result and the URL state to the records-template `data`.
// Pure: no AIUX or lit imports, so node:test covers it.
import {AGENT_KEYS, AGENT_NAMES, CONVERSATION_STATES, TIMEFRAMES} from '../../data/conversations-mock.js';
import {normaliseFilters} from '../../data/conversations-service.js';

export const PAGE_SIZES = Object.freeze(['25', '50', '100']);
export const DENSITIES = Object.freeze(['table', 'compact', 'cards']);
export const DEFAULT_DENSITY = 'table';
export const FILTER_KEYS = Object.freeze(['id', 'user', 'agent', 'state', 'timeframe']);

// The applied-filter key each URL key stands for: q is the conversation id, days the timeframe.
export function toFilters(state = {}) {
  return {
    id: state.q ?? '',
    user: state.user ?? '',
    agent: state.agent ?? '',
    state: state.state ?? '',
    timeframe: state.days ?? ''
  };
}

export function fromFilters(filters = {}) {
  return {
    q: filters.id ?? '',
    user: filters.user ?? '',
    agent: filters.agent ?? '',
    state: filters.state ?? '',
    days: filters.timeframe ?? ''
  };
}

/**
 * The filters in force. A `view` in the URL fills in any filter the URL leaves at
 * its default, so a bare `?view=cx` shows that view's results. Filters written in
 * the URL always win over the view.
 * @param {Record<string, any>} state URL state
 * @param {{id: string, values: object}[]} views saved views, with their values
 */
export function effectiveFilters(state, views = []) {
  const base = toFilters(state);
  const view = views.find((item) => item.id === state.view);
  if (!view) return base;
  for (const key of FILTER_KEYS) {
    if (base[key] === '' && view.values?.[key]) base[key] = view.values[key];
  }
  return base;
}

// A known saved view names the current view only while the filters in force are exactly its values; a URL
// filter that differs from the view makes it Custom. With no known view, no filter means "All conversations"
// and any filter means Custom.
// Both sides go through normaliseFilters, the same cleaning the service applies before it matches or stores a view,
// so a filter typed as "Lucas" is the view saved from "lucas".
function viewIdOf(state, views, filters) {
  const view = views.find((item) => item.id === state.view);
  if (view) {
    const applied = normaliseFilters(filters);
    const saved = normaliseFilters(view.values);
    const same = FILTER_KEYS.every((key) => applied[key] === saved[key]);
    return same ? view.id : '';
  }
  return FILTER_KEYS.some((key) => filters[key] !== '') ? '' : 'all';
}

const TONES = {open: 'info', completed: 'success', faulted: 'error'};

function columns(messages) {
  return [
    {
      key: 'title',
      label: messages.columns.conversation,
      type: 'link',
      linkKey: 'href',
      captionKey: 'idText',
      truncate: 220,
      rowHeader: true,
      width: '38%',
      badgeKey: 'handoff',
      badgeMap: {true: {tone: 'warning', label: messages.handoff}}
    },
    {key: 'user', label: messages.columns.user, type: 'text', hideBelow: 'desktop', width: '20%'},
    {
      key: 'state',
      label: messages.columns.state,
      type: 'badge',
      captionKey: 'startedText',
      width: '120px',
      badgeMap: Object.fromEntries(
        CONVERSATION_STATES.map((state) => [state, {tone: TONES[state], label: messages.stateLabels[state]}])
      )
    },
    {key: 'agents', label: messages.columns.agents, type: 'text', hideBelow: 'desktop', width: '18%'},
    {key: 'last', label: messages.columns.last, type: 'datetime', sortable: false, width: '150px'},
    {
      key: 'trace',
      label: messages.columns.trace,
      type: 'link',
      linkKey: 'traceHref',
      align: 'end',
      width: '120px'
    }
  ];
}

function rowData(row, basePath, messages) {
  const href = `${basePath}/records/${row.id}`;
  return {
    id: row.id,
    title: row.title,
    href,
    idText: `${row.id.slice(0, 8)}…`,
    user: row.user,
    state: row.state,
    stateLabel: messages.stateLabels[row.state],
    stateTone: TONES[row.state],
    startedText: messages.started(row.startedAt),
    last: row.lastAt,
    agents: row.agents.join(', '),
    handoff: row.handoff,
    trace: messages.openTrace,
    traceHref: href
  };
}

function fields(messages) {
  return [
    {
      id: 'id',
      label: messages.fields.conversation,
      type: 'text',
      placeholder: messages.fields.conversationPlaceholder
    },
    {
      id: 'user',
      label: messages.fields.user,
      type: 'text',
      placeholder: messages.fields.userPlaceholder
    },
    {
      id: 'agent',
      label: messages.fields.agent,
      type: 'select',
      options: [
        {value: '', label: messages.fields.allAgents},
        ...AGENT_KEYS.map((key) => ({value: key, label: AGENT_NAMES[key]}))
      ]
    },
    {
      id: 'state',
      label: messages.fields.state,
      type: 'select',
      options: [
        {value: '', label: messages.fields.allStates},
        ...CONVERSATION_STATES.map((value) => ({value, label: messages.stateLabels[value]}))
      ]
    },
    {
      id: 'timeframe',
      label: messages.fields.timeframe,
      type: 'select',
      options: [
        {value: '', label: messages.fields.anyTime},
        ...TIMEFRAMES.map((days) => ({value: days, label: messages.lastDays(days)}))
      ]
    }
  ];
}

function chipsFor(filters, messages) {
  const labelFor = {
    id: (value) => messages.chips.conversation(value),
    user: (value) => messages.chips.user(value),
    agent: (value) => messages.chips.agent(AGENT_NAMES[value] ?? value),
    state: (value) => messages.chips.state(messages.stateLabels[value] ?? value),
    timeframe: (value) => messages.chips.timeframe(value)
  };
  return FILTER_KEYS.filter((key) => filters[key] !== '').map((key) => ({
    id: key,
    label: labelFor[key](filters[key])
  }));
}

/**
 * Builds the records-template `data` from a service result.
 *
 * `error` (a failed load) shows the error state; with no result yet the results
 * section shows its loading state. A filter that leaves no rows gives the
 * no-match hint. `resultCount` is the count for the filter sheet's Show results
 * button; null until a draft has been counted.
 *
 * @param {object|null} result queryConversations result merged with listViews and the effective filters
 * @param {{q: string, user: string, agent: string, state: string, days: string, view: string, page: number, size: string}} state URL state
 * @param {ReturnType<typeof import('./messages.js').messages>} messages
 * @param {{basePath?: string, error?: boolean, density?: string, resultCount?: number|null}} [status]
 */
export function toRecordsData(result, state, messages, {basePath = '', error = false, density = DEFAULT_DENSITY, resultCount = null} = {}) {
  const views = result?.views ?? [];
  const filters = effectiveFilters(state, views);
  const filtered = FILTER_KEYS.some((key) => filters[key] !== '');
  const failed = Boolean(error);
  const rows = result ? result.rows : [];
  let sectionState = 'loading';
  if (failed) sectionState = 'error';
  else if (result) sectionState = rows.length ? 'ready' : 'empty';
  const stateMessage = failed
    ? messages.loadError
    : sectionState === 'empty'
      ? filtered
        ? messages.noMatchHint
        : messages.noConversations
      : '';
  const pageSize = Number(state.size) || 25;

  return {
    eyebrow: messages.eyebrow,
    heading: messages.title,
    lead: messages.lead,
    live: false,
    views: views.map(({id, name, scope}) => ({id, name, scope})),
    viewId: viewIdOf(state, views, filters),
    fields: fields(messages),
    applied: {...filters},
    draft: null,
    chips: chipsFor(filters, messages),
    resultCount,
    searchField: 'user',
    sheetOpen: false,
    density: DENSITIES.includes(density) ? density : DEFAULT_DENSITY,
    results: {
      state: sectionState,
      stateMessage,
      countText: result ? (filtered ? messages.countText.matching(result.total) : messages.countText.total(result.total)) : '',
      caption: messages.caption,
      columns: columns(messages),
      rows: rows.map((row) => rowData(row, basePath, messages)),
      mobileList: {titleKey: 'title', lineKeys: ['user', 'agents', 'last'], leading: 'dot', badgeKey: 'state', trailing: 'chevron'}
    },
    pagination: {
      page: result ? result.page : 1,
      pageCount: result ? result.pageCount : 1,
      pageSize
    }
  };
}
