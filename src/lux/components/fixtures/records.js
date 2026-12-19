// Records board data (Records.dc.html script, with the tablet and mobile wrappers),
// in the `data` shape of templates/records-template. Stories import these; the build
// excludes fixtures/ (aiux.json, .nowpackignore). Rows come from tables.js and the
// filter fields and saved views from filters.js.
import {RECORD_COLUMNS, RECORD_ROWS, RECORD_STATES} from './tables.js';
import {RECORD_FIELDS} from './filters.js';

const TOTAL = 1240;

// The conversation filter is a text field, so it comes first, as on the board.
const FIELDS = [{id: 'id', label: 'Conversation', type: 'text', placeholder: 'sys_id or URL'}, ...RECORD_FIELDS];

// Columns for a 696 to 1024 table: the key columns stay visible; User and Agent hide below desktop width.
const COLUMNS = RECORD_COLUMNS.map((column) => {
  const widths = {title: '38%', user: '20%', state: '120px', agents: '18%', last: '150px', trace: '120px'};
  const extra = {
    title: {width: widths.title, truncate: 220},
    last: {sortable: false, width: widths.last},
    user: {hideBelow: 'desktop', width: widths.user},
    agents: {hideBelow: 'desktop', width: widths.agents}
  }[column.key] ?? {width: widths[column.key]};
  return {...column, ...extra};
});
const PAGE_SIZE = 50;

// Board views: the default plus three saved views, each with its scope.
const VIEWS = [
  {id: 'all', name: 'All conversations', scope: 'Default'},
  {id: 'faulted', name: 'Faulted this week', scope: 'Mine'},
  {id: 'cx', name: 'CX agent · open', scope: 'Team'},
  {id: 'handoffs', name: 'Retriever · last 7 days', scope: 'Mine'}
];

const EMPTY_APPLIED = {id: '', user: '', agent: '', state: '', timeframe: ''};

// Board row values with the badge tone and label the cards show.
const ROWS = RECORD_ROWS.map((row) => ({
  ...row,
  stateLabel: RECORD_STATES[row.state].label,
  stateTone: RECORD_STATES[row.state].tone
}));

// Long text at 320 px: long titles, a long user name and a long agent list.
const LONG_ROWS = [
  {
    ...ROWS[4],
    id: 'long',
    title: 'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and every retry the agent made',
    href: '#records/long',
    idText: 'long…',
    user: 'onecx_user003@example.com with a display name far longer than a phone column allows',
    agents: 'MyNow Hub CX Agent, Resolution Retriever, Case Summarizer',
    trace: 'Open trace',
    traceHref: '#records/long/trace'
  },
  ...ROWS.slice(0, 3)
];

// The board's filter match, on the row fields the template receives.
function matches(row, applied) {
  const {id = '', user = '', agent = '', state = '', timeframe = ''} = applied;
  const day = new Date(row.last).getUTCDate();
  return (
    (!id || row.id.startsWith(id.trim().toLowerCase().slice(0, 8))) &&
    (!user || row.user.toLowerCase().includes(user.toLowerCase())) &&
    (!agent || row.agents.toLowerCase().includes(agent.toLowerCase())) &&
    (!state || row.state === state) &&
    (!timeframe || 18 - day < Number(timeframe))
  );
}

const STATE_LABEL = {open: 'Open', completed: 'Completed', faulted: 'Faulted'};

// Applied filters as removable chips; the id is the applied key the template removes.
function chipsFor(applied) {
  const labels = {id: 'Conversation', user: 'User', agent: 'Agent', state: 'State', timeframe: 'Last'};
  return Object.entries(applied)
    .filter(([, value]) => value)
    .map(([id, value]) => ({
      id,
      label: id === 'timeframe' ? `Last ${value} days` : id === 'state' ? `State: ${STATE_LABEL[value] ?? value}` : `${labels[id]}: ${value}`
    }));
}

const DENSITY_DEFAULT = 'table';

/**
 * The Records template data. Options override one section or one filter state:
 * `applied` and `draft` are filter values, `state` is the results section state,
 * `rows` replaces the filtered board rows (for LongText).
 */
export function makeRecordsData({
  density = DENSITY_DEFAULT,
  applied = EMPTY_APPLIED,
  draft = null,
  sheetOpen = false,
  viewId = 'all',
  state,
  stateMessage = '',
  rows,
  total,
  long = false
} = {}) {
  const shown = rows ?? (long ? LONG_ROWS : ROWS.filter((row) => matches(row, applied)));
  const filtered = Object.values(applied).some(Boolean) || long || rows !== undefined;
  const count = total ?? (filtered ? shown.length : TOTAL);
  const resultState = state ?? (shown.length ? 'ready' : 'empty');
  const pageCount = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const draftRows = draft ? ROWS.filter((row) => matches(row, draft)).length : shown.length;
  return {
    eyebrow: 'Explore',
    heading: 'Records',
    lead: 'Search live conversation records and open the full execution trace.',
    live: true,
    views: VIEWS,
    viewId,
    fields: FIELDS,
    applied,
    draft,
    chips: chipsFor(applied),
    resultCount: draftRows,
    searchField: 'user',
    sheetOpen,
    density,
    results: {
      state: resultState,
      stateMessage:
        stateMessage ||
        (resultState === 'empty' ? (filtered ? 'Try a wider timeframe or clear the agent filter.' : 'Conversations appear here once users start chatting.') : ''),
      countText: filtered ? `${count.toLocaleString('en-US')} matching conversations` : `${count.toLocaleString('en-US')} conversations · first ${shown.length} shown`,
      columns: COLUMNS,
      rows: shown,
      caption: 'Conversation records',
      mobileList: {titleKey: 'title', lineKeys: ['user', 'agents', 'last'], leading: 'dot', badgeKey: 'state', trailing: 'chevron'}
    },
    pagination: {page: 1, pageCount, pageSize: PAGE_SIZE}
  };
}

export const RECORDS_DATA = makeRecordsData();

// The "Faulted this week" saved view: state faulted, last 7 days.
export const RECORDS_FILTERED_APPLIED = {id: '', user: '', agent: '', state: 'faulted', timeframe: '7'};

// A mobile sheet draft that matches rows (open conversations in the last 14 days).
export const RECORDS_SHEET_DRAFT = {id: '', user: '', agent: '', state: 'open', timeframe: '14'};
