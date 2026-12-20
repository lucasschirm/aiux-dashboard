// Logs.dc.html board data in the logs-template `data` shape (English, as the board shows it).
// Stories import these; the build excludes fixtures/ (aiux.json, .nowpackignore).
// The host returns rows for the level, query, sort and page it was given, so these rows already match.

const ROWS = [
  {id: 'l1', created: '2026-12-18 06:41:22', level: 'Information', module: 'FeedApi', method: 'getUserFeed', message: 'Ranked 6 cards for user 3f9c… in 412 ms [ms=412]'},
  {id: 'l2', created: '2026-12-18 06:41:21', level: 'Warning', module: 'Intents', method: 'fetchIntents', message: 'Personalization service returned 401; continuing without intent matching'},
  {id: 'l3', created: '2026-12-18 06:41:20', level: 'Error', module: 'TmsClient', method: 'fetchTasksForUser', message: 'Task service timeout after 5000 ms for user 3f9c… [ms=5000]'},
  {id: 'l4', created: '2026-12-18 06:40:58', level: 'Information', module: 'InsightRefresh', method: 'publish', message: 'Published generation 1842 · data through 06:26 UTC'},
  {id: 'l5', created: '2026-12-18 06:40:12', level: 'Debug', module: 'TraceApi', method: 'conversationTrace', message: 'Trace shaped: 17 messages, 1 run, 11 steps, 9 generations'},
  {id: 'l6', created: '2026-12-18 06:39:47', level: 'Warning', module: 'InsightRefresh', method: 'readReport', message: 'Snapshot lag 14 min exceeds 10 min threshold; marking stale'},
  {id: 'l7', created: '2026-12-18 06:35:03', level: 'Information', module: 'Exposure', method: 'record', message: 'Recorded 4 exposures for widget learning_credits'},
  {id: 'l8', created: '2026-12-18 06:31:44', level: 'Debug', module: 'Scoring', method: 'computeFinal', message: 'core=74.0 fatigue=0 boost=8 final=82.0 for candidate LCA0362188'},
  {id: 'l9', created: '2026-12-18 06:30:10', level: 'Information', module: 'Logs', method: 'telemetry', message: 'Telemetry cache refreshed: 1,000 rows, mean 182 ms [ms=38]'},
  {id: 'l10', created: '2026-12-18 06:22:51', level: 'Error', module: 'Quality', method: 'evaluate', message: 'Monitor "Tool error rate" failed: snapshot older than ten minutes'},
  {id: 'l11', created: '2026-12-18 06:15:09', level: 'Information', module: 'FeedApi', method: 'getUserFeed', message: 'Ranked 5 cards for user a71e… in 388 ms [ms=388]'},
  {id: 'l12', created: '2026-12-18 06:02:37', level: 'Warning', module: 'TmsClient', method: 'fetchTasksForUser', message: 'Retrying after HTTP 429 (attempt 2 of 3)'}
];

const LEVELS = [
  {value: 'Debug', label: 'Debug', tone: '', badgeTone: 'neutral', count: 340},
  {value: 'Information', label: 'Information', tone: 'info', badgeTone: 'info', count: 1204},
  {value: 'Warning', label: 'Warning', tone: 'warning', badgeTone: 'warning', count: 86},
  {value: 'Error', label: 'Error', tone: 'error', badgeTone: 'error', count: 12}
];

const TELEMETRY = [
  {label: 'Mean time', value: 182, format: 'duration', sub: 'Last 1,000 timed logs'},
  {label: 'Slowest average', valueText: '1,940 ms', valueTone: 'warning', sub: 'TmsClient.fetchTasksForUser'}
];

const TABLE = {
  title: "Today's messages",
  total: 1642,
  rows: ROWS,
  sort: {key: 'created', dir: 'desc'},
  page: 1,
  pageCount: 17,
  pageSize: 100,
  emptyHeading: 'No log messages',
  emptyBody: 'No messages have been logged today.'
};

export const LOGS_BASE = {
  header: {eyebrow: 'Admin', title: 'Logs', lead: "Today's application messages. Pick a level card to filter by level, and search to highlight matches."},
  level: null,
  query: '',
  levels: {state: 'ready', period: 'today', items: LEVELS},
  telemetry: {state: 'ready', cacheMinutes: 10, items: TELEMETRY},
  table: TABLE
};

export const LOGS_DATA = LOGS_BASE;

export const LOGS_LOADING = {
  ...LOGS_BASE,
  levels: {...LOGS_BASE.levels, state: 'loading', items: []},
  telemetry: {...LOGS_BASE.telemetry, state: 'loading', items: []},
  table: {...TABLE, state: 'loading', rows: []}
};

export const LOGS_EMPTY = {
  ...LOGS_BASE,
  levels: {...LOGS_BASE.levels, items: LEVELS.map((level) => ({...level, count: 0}))},
  table: {...TABLE, total: 0, rows: [], pageCount: 1}
};

export const LOGS_ERROR = {
  ...LOGS_BASE,
  table: {...TABLE, state: 'error', rows: []}
};

export const LOGS_LONG_TEXT = {
  ...LOGS_BASE,
  table: {
    ...TABLE,
    rows: ROWS.map((row, index) => (index % 3 === 0
      ? {
          ...row,
          module: 'InsightRefreshSnapshotPublisherWithVeryLongModuleNameForWrapCheck',
          method: 'publishGenerationAndNotifyEveryDownstreamConsumerOfTheChange',
          message: 'Published generation 1842 and notified every downstream consumer of the snapshot change, including the feed, the analytics projections and the audit trail, after a retry'
        }
      : row))
  }
};

export const LOGS_LEVEL_SELECTED = {
  ...LOGS_BASE,
  level: 'Warning',
  table: {...TABLE, total: 86, rows: ROWS.filter((row) => row.level === 'Warning'), pageCount: 1}
};

export const LOGS_SEARCHING = {
  ...LOGS_BASE,
  query: 'timeout',
  table: {...TABLE, total: 1642, rows: ROWS.filter((row) => row.message.toLowerCase().includes('timeout')), pageCount: 1}
};

export const LOGS_NO_RESULTS = {
  ...LOGS_BASE,
  query: 'zzz-no-match',
  table: {...TABLE, rows: [], pageCount: 1, emptyBody: 'No messages match your filter.'}
};
