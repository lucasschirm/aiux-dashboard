import {attr, json} from '@playbook/story';
import './data-table.js';
import {
  ADMIN_COLUMNS,
  ADMIN_ROWS,
  AGENT_COLUMNS,
  AGENT_FOOTER,
  AGENT_ROWS,
  LEADERBOARD_COLUMNS,
  LEADERBOARD_ROWS,
  LOG_COLUMNS,
  LOG_ROWS,
  RECORD_COLUMNS,
  RECORD_ROWS,
  TOOL_COLUMNS,
  TOOL_ROWS
} from '../../fixtures/tables.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-data-table';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({
  columns,
  rows,
  sort,
  sortMode,
  selectable,
  selectedId,
  density,
  zebra,
  caption,
  footer,
  rowActions,
  highlight,
  mobileLayout,
  mobileList,
  minWidth,
  emptyHeading,
  emptyBody,
  emptyActionLabel,
  state
}) => {
  const flags = [selectable ? 'selectable' : '', zebra ? 'zebra' : ''].filter(Boolean).join(' ');
  return `<${TAG} ${flags} columns="${json(columns)}" rows="${json(rows)}" sort="${json(sort)}" sort-mode="${attr(sortMode)}" selected-id="${attr(selectedId)}" density="${attr(density)}" caption="${attr(caption)}" footer="${json(footer)}" row-actions="${json(rowActions)}" highlight="${attr(highlight)}" mobile-layout="${attr(mobileLayout)}" mobile-list="${json(mobileList)}" min-width="${attr(minWidth)}" empty-heading="${attr(emptyHeading)}" empty-body="${attr(emptyBody)}" empty-action-label="${attr(emptyActionLabel)}" state="${attr(state)}"></${TAG}>`;
};

const ADMIN_ACTIONS = [
  {id: 'edit', label: 'Edit', icon: 'pencil'},
  {id: 'delete', label: 'Delete', icon: 'trash', tone: 'error'}
];

// Degenerate numbers: zero totals, a missing rate, huge counts, negatives and one-point or flat trends.
const EDGE_COLUMNS = [
  {key: 'name', label: 'Widget', type: 'text', rowHeader: true},
  {key: 'received', label: 'Received', type: 'number', format: 'integer', sortable: true},
  {key: 'shown', label: 'Shown', type: 'number', format: 'integer', sortable: true},
  {key: 'rate', label: 'Rate', type: 'number', format: 'percent', sortable: true},
  {key: 'trend', label: 'Trend', type: 'trend'}
];

const EDGE_ROWS = [
  {id: 'zero', name: 'Zero totals', received: 0, shown: 0, rate: null, trend: []},
  {id: 'huge', name: 'Very large counts', received: 1250000000, shown: 1000000, rate: 1, trend: [5, 5, 5, 5]},
  {id: 'negative', name: 'Negative delta', received: -40, shown: null, rate: -0.25, trend: [3]},
  {id: 'flat', name: 'Flat trend', received: 12, shown: 12, rate: 1, trend: [4, 4, 4, 4]}
];

// Long text at 320px: long titles, a long user name and a long error column.
const LONG_ROWS = [
  {
    id: 'long',
    title: 'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and every retry the agent made',
    href: '#records/long',
    idText: 'long…',
    user: 'onecx_user003@example.com with a display name far longer than a phone column allows',
    state: 'faulted',
    startedText: 'Started Dec 15, 7:28 AM',
    last: '2026-12-15T07:29:00Z',
    agents: 'MyNow Hub CX Agent, Resolution Retriever, Case Summarizer',
    trace: 'Open trace',
    traceHref: '#records/long/trace'
  }
];

export default {
  title: 'Components/Organisms/Data Table',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    columns: RECORD_COLUMNS,
    rows: RECORD_ROWS,
    sort: {key: 'last', dir: 'desc'},
    sortMode: 'client',
    selectable: false,
    selectedId: '',
    density: 'comfortable',
    zebra: false,
    caption: 'Conversation records',
    footer: null,
    rowActions: [],
    highlight: '',
    mobileLayout: 'scroll',
    mobileList: null,
    minWidth: 760,
    emptyHeading: '',
    emptyBody: '',
    emptyActionLabel: '',
    state: 'ready'
  },
  render
};

// Below 40rem the Records board shows dot rows; state and last activity sit under the title, as on the board.
export const Default = {
  args: {
    mobileLayout: 'list',
    mobileList: {titleKey: 'title', lineKeys: ['user', 'state', 'last'], leading: 'dot', badgeKey: 'state', trailing: 'chevron'}
  }
};

// Below 40rem the Leaderboard board shows widget rows with the three engagement stats and the trend.
export const Leaderboard = {
  args: {
    columns: LEADERBOARD_COLUMNS,
    rows: LEADERBOARD_ROWS,
    sort: {key: 'shown', dir: 'desc'},
    selectable: true,
    selectedId: 'learning_credits',
    minWidth: 1080,
    caption: 'Widget performance',
    mobileLayout: 'list',
    mobileList: {
      titleKey: 'name',
      leading: 'badge',
      badgeKey: 'health',
      statsKeys: ['shown', 'eng', 'dismiss'],
      trendKey: 'trend',
      trailing: 'chevron'
    }
  }
};

export const Admin = {
  args: {
    columns: ADMIN_COLUMNS,
    rows: ADMIN_ROWS,
    sort: null,
    rowActions: ADMIN_ACTIONS,
    minWidth: 860,
    caption: 'Widget records'
  }
};

export const Logs = {
  args: {
    columns: LOG_COLUMNS,
    rows: LOG_ROWS,
    sort: {key: 'created', dir: 'desc'},
    density: 'compact',
    highlight: 'timeout',
    minWidth: 900,
    caption: 'Application log messages'
  }
};

export const Compact = {
  args: {density: 'compact', caption: 'Conversation records, compact'}
};

export const Zebra = {
  args: {
    columns: TOOL_COLUMNS,
    rows: TOOL_ROWS,
    sort: null,
    zebra: true,
    minWidth: 820,
    caption: 'Tool executions'
  }
};

export const WithFooter = {
  args: {
    columns: AGENT_COLUMNS,
    rows: AGENT_ROWS,
    sort: null,
    footer: AGENT_FOOTER,
    caption: 'Agent activity'
  }
};

export const MobileList = {
  args: {
    columns: ADMIN_COLUMNS,
    rows: ADMIN_ROWS,
    sort: null,
    rowActions: ADMIN_ACTIONS,
    mobileLayout: 'list',
    mobileList: {titleKey: 'name', lineKeys: ['key', 'source'], leading: 'none', trailing: 'action'},
    caption: 'Widget records'
  }
};

export const Empty = {
  args: {
    rows: [],
    emptyHeading: 'No widgets match these filters',
    emptyBody: 'Widen the date range or clear the source, JTBD and quick filters.',
    emptyActionLabel: 'Clear filters'
  }
};

export const Loading = {args: {state: 'loading'}};

export const Error = {args: {state: 'error'}};

export const EdgeValues = {
  args: {
    columns: EDGE_COLUMNS,
    rows: EDGE_ROWS,
    sort: null,
    caption: 'Edge values',
    minWidth: 640
  }
};

export const LongText = {
  // The table keeps its own scroll region here, so the story stays on the scroll layout at 320px.
  args: {rows: LONG_ROWS, caption: 'Long text', sort: null, mobileLayout: 'scroll'}
};

export const ServerSort = {
  args: {sortMode: 'server', sort: {key: 'last', dir: 'desc'}, caption: 'Conversation records, sorted by the server'}
};
