// Table data copied from the design boards (English, as the boards show it).
// Stories import these; the build excludes fixtures/ (aiux.json, .nowpackignore).
// Column definitions mirror each board's table; rows keep raw values so the
// component formats them.

// Records board: conversation rows (Records.dc.html, script `data`).
const RECORD_DAYS = [
  ['vpn access issue', '98354e68', 'onecx_user018@example.com', 'open', 18, '6:40 AM', '6:41 AM', 'Resolution Retriever', false],
  ['Show me list of cases', '243da654', 'onecx_user001@example.com', 'open', 17, '2:57 PM', '2:57 PM', 'MyNow Hub CX Agent', false],
  ['Update case CS9775757', '4c78ee94', 'onecx_user001@example.com', 'completed', 17, '2:36 PM', '2:37 PM', 'MyNow Hub CX Agent', false],
  ['how can I see my instances?', 'c0d6aed0', 'lucas.s', 'open', 17, '2:29 PM', '2:29 PM', 'Resolution Retriever', false],
  ['Newly onboarded user unable to log in to the support portal', '0c02eabb', 'pallavi.n', 'open', 16, '12:51 AM', '1:12 AM', 'Resolution Retriever', true],
  ['ldap related issues', 'b44796b7', 'pallavi.n', 'completed', 16, '12:04 AM', '12:04 AM', 'Resolution Retriever', false],
  ['file attachment issues', '52659673', 'pallavi.n', 'completed', 15, '11:56 AM', '12:03 PM', 'Resolution Retriever', false],
  ['The Update Record step in my flow is not executing even though…', '0de3b22b', 'onecx_user003@example.com', 'completed', 15, '7:30 AM', '7:31 AM', 'Resolution Retriever', false],
  ['Plugin activation fails with an error, how do I fix it?', 'b8a37ae7', 'onecx_user003@example.com', 'completed', 15, '7:29 AM', '7:30 AM', 'Resolution Retriever', false],
  ['Email reader job is stuck running for more than 2 hours', '746372e7', 'onecx_user003@example.com', 'open', 15, '7:28 AM', '7:29 AM', 'Resolution Retriever', true],
  ['show me onecx user013 cases', '0c92a3ce', 'onecx_user014@example.com', 'faulted', 14, '7:03 PM', '7:15 PM', 'MyNow Hub CX Agent', false],
  ['can you get me the list of the users', '3951e7ca', 'onecx_user014@example.com', 'faulted', 14, '6:58 PM', '7:02 PM', 'MyNow Hub CX Agent', false],
  ["get me Ahmad's email address", 'affc1f42', 'ricky.c', 'faulted', 14, '6:39 PM', '6:45 PM', 'MyNow Hub CX Agent, Resolution Retriever', true],
  ['get my cases', '5c9fb753', 'onecx_user014@example.com', 'completed', 14, '6:23 PM', '6:23 PM', 'MyNow Hub CX Agent', false],
  ['What was in the Australia release?', '3990fa7e', 'onecx_user018@example.com', 'completed', 12, '11:21 PM', '11:21 PM', 'Resolution Retriever', false],
  ['vpn issues', 'd7e88c22', 'onecx_user002@example.com', 'completed', 11, '4:30 PM', '4:30 PM', 'Resolution Retriever', false]
];

// Converts a board clock such as "6:41 AM" on a December 2026 day to an ISO instant (UTC).
function isoAt(day, clock) {
  const [, hour, minute, meridiem] = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(clock);
  const hours24 = (Number(hour) % 12) + (meridiem === 'PM' ? 12 : 0);
  return `2026-12-${String(day).padStart(2, '0')}T${String(hours24).padStart(2, '0')}:${minute}:00Z`;
}

export const RECORD_STATES = {
  open: {tone: 'info', label: 'Open'},
  completed: {tone: 'success', label: 'Completed'},
  faulted: {tone: 'error', label: 'Faulted'}
};

export const RECORD_COLUMNS = [
  {
    key: 'title',
    label: 'Conversation',
    type: 'link',
    linkKey: 'href',
    captionKey: 'idText',
    truncate: 360,
    rowHeader: true,
    badgeKey: 'handoff',
    badgeMap: {true: {tone: 'warning', label: 'Handoff'}}
  },
  {key: 'user', label: 'User', type: 'text'},
  {key: 'state', label: 'State', type: 'badge', badgeMap: RECORD_STATES, captionKey: 'startedText'},
  {key: 'agents', label: 'Agents', type: 'text'},
  {key: 'last', label: 'Last activity', type: 'datetime', sortable: true},
  {key: 'trace', label: 'Actions', type: 'link', linkKey: 'traceHref', align: 'end'}
];

export const RECORD_ROWS = RECORD_DAYS.map(([title, id, user, state, day, started, last, agents, handoff]) => ({
  id,
  title,
  href: `#records/${id}`,
  idText: `${id}…`,
  user,
  state,
  startedText: `Started Dec ${day}, ${started}`,
  last: isoAt(day, last),
  agents,
  handoff,
  trace: 'Open trace',
  traceHref: `#records/${id}/trace`
}));

// Leaderboard board: widget performance (Leaderboard.dc.html, script `raw`).
export const HEALTH_STATES = {
  healthy: {tone: 'success', label: 'Healthy'},
  under: {tone: 'warning', label: 'Under-performing'},
  ignored: {tone: 'neutral', label: 'Ignored'},
  rejected: {tone: 'error', label: 'Rejected'},
  hidden: {tone: 'neutral', label: 'Never shown'},
  dormant: {tone: 'neutral', label: 'Dormant'},
  low: {tone: 'info', label: 'Low sample'}
};

// Twelve weekly points per widget, as the board draws them from its slope.
export function trendPoints(slope, index) {
  return Array.from({length: 12}, (_, j) => Math.max(0.5, 10 * (1 + slope * j) + Math.sin(j * 1.7 + index) * 0.9)).map(
    (value) => Math.round(value * 10) / 10
  );
}

const LEADERBOARD_RAW = [
  ['Learning credits about to expire', 'learning_credits', 'Action', 'Now Learning', 'healthy', 6420, 5890, 31.2, 3.1, 1104, 1.8, 0.06],
  ['Resume learning', 'resume_learning', 'Action', 'Now Learning', 'healthy', 5980, 5320, 27.4, 4.0, 812, 2.3, 0.03],
  ['Case awaiting your info', 'case_awaiting', 'Action', 'Customer Service', 'healthy', 4110, 3960, 24.8, 2.2, 640, 1.4, 0.02],
  ['Upgrade available', 'upgrade_avail', 'Awareness', 'Store', 'under', 5200, 4410, 9.6, 7.8, 210, 3.9, -0.02],
  ['Instance alert', 'instance_alert', 'Action', 'Instance Ops', 'healthy', 2870, 2800, 22.1, 1.9, 380, 1.2, 0.01],
  ['Billing overdue', 'billing_overdue', 'Action', 'Billing', 'under', 1940, 1610, 12.4, 5.5, 120, 3.1, -0.01],
  ['Account review due', 'account_review', 'Awareness', 'Account', 'ignored', 3300, 3050, 2.1, 1.2, 18, 5.6, -0.03],
  ['Knowledge 26 campaign', 'campaign_k26', 'Awareness', 'Marketing', 'rejected', 4800, 4520, 4.2, 18.6, 40, 4.4, -0.05],
  ['P1 incident update', 'incident_p1', 'Action', 'ITSM', 'low', 22, 18, 38.9, 0, 6, 1.0, 0.0],
  ['Survey request', 'survey_req', 'Awareness', 'Survey', 'dormant', 640, 410, 6.3, 3.9, 12, 6.2, -0.07],
  ['Renew subscription', 'renew_sub', 'Action', 'Billing', 'hidden', 1120, 0, null, null, 0, null, 0],
  ['Welcome tour', 'welcome_tour', 'Awareness', 'Onboarding', 'hidden', 4018, 0, null, null, 0, null, 0]
];

export const LEADERBOARD_COLUMNS = [
  {key: 'name', label: 'Widget', type: 'text', captionKey: 'caption', width: 180, rowHeader: true},
  {key: 'health', label: 'Health', type: 'badge', badgeMap: HEALTH_STATES},
  {key: 'received', label: 'Received', type: 'number', format: 'integer', sortable: true},
  {key: 'shown', label: 'Shown', type: 'number', format: 'integer', sortable: true},
  {key: 'showRate', label: 'Show rate', type: 'number', format: 'percent', digits: 1, sortable: true},
  {key: 'eng', label: 'Engagement', type: 'number', format: 'percent', digits: 1, sortable: true},
  {key: 'dismiss', label: 'Dismissed', type: 'number', format: 'percent', digits: 1, sortable: true},
  {key: 'completed', label: 'Completed', type: 'number', format: 'integer', sortable: true},
  {key: 'rank', label: 'Avg rank', type: 'number', sortable: true},
  {key: 'trend', label: 'Trend (12 wk)', type: 'trend'}
];

export const LEADERBOARD_ROWS = LEADERBOARD_RAW.map((row, index) => {
  const [name, key, type, source, health, received, shown, eng, dismiss, completed, rank, slope] = row;
  return {
    id: key,
    name,
    caption: `${key} · ${type} · ${source}`,
    health,
    received,
    // The board shows low-sample counts with an asterisk; text keeps that mark and still sorts numerically.
    shown: shown > 0 && shown < 30 ? `${shown} *` : shown,
    showRate: received ? shown / received : null,
    eng: eng === null ? null : eng / 100,
    dismiss: dismiss === null ? null : dismiss / 100,
    completed,
    rank,
    trend: trendPoints(slope, index)
  };
});

// Admin board: widget records (Admin.dc.html, script `CFG.widgets`).
export const ADMIN_COLUMNS = [
  {key: 'name', label: 'Name', type: 'text', sortable: true, truncate: 220, rowHeader: true},
  {key: 'key', label: 'Widget key', type: 'mono', sortable: true},
  {key: 'type', label: 'Type', type: 'text', sortable: true},
  {key: 'ct', label: 'Content type', type: 'text', sortable: true},
  {key: 'source', label: 'Source system', type: 'text', sortable: true},
  {key: 'boost', label: 'Boost tier', type: 'number', format: 'integer', sortable: true, align: 'end'},
  {key: 'active', label: 'Active', type: 'badge', sortable: true, badgeMap: {Yes: {tone: 'success', label: 'Yes'}, No: {tone: 'neutral', label: 'No'}}}
];

export const ADMIN_ROWS = [
  {id: 'learning_credits', name: 'Learning credits about to expire', key: 'learning_credits', type: 'action', ct: 'learning', source: 'Now Learning', boost: 2, active: 'Yes'},
  {id: 'resume_learning', name: 'Resume learning', key: 'resume_learning', type: 'action', ct: 'learning', source: 'Now Learning', boost: 1, active: 'Yes'},
  {id: 'case_awaiting', name: 'Case awaiting your info', key: 'case_awaiting', type: 'action', ct: 'case', source: 'Customer Service', boost: null, active: 'Yes'},
  {id: 'upgrade_avail', name: 'Upgrade available', key: 'upgrade_avail', type: 'awareness', ct: 'upgrade_alert', source: 'Store', boost: 2, active: 'Yes'},
  {id: 'instance_alert', name: 'Instance alert', key: 'instance_alert', type: 'action', ct: 'instance_alert', source: 'Instance Ops', boost: 3, active: 'Yes'},
  {id: 'billing_overdue', name: 'Billing overdue', key: 'billing_overdue', type: 'action', ct: 'billing', source: 'Billing', boost: null, active: 'Yes'},
  {id: 'campaign_k26', name: 'Knowledge 26 campaign', key: 'campaign_k26', type: 'awareness', ct: 'campaign', source: 'Marketing', boost: 1, active: 'Yes'},
  {id: 'welcome_tour', name: 'Welcome tour', key: 'welcome_tour', type: 'awareness', ct: 'manual', source: 'Onboarding', boost: null, active: 'No'}
];

// Logs board: application log messages (Logs.dc.html, script `data`).
const LOG_LEVELS = {
  0: {tone: 'neutral', label: 'Debug'},
  1: {tone: 'info', label: 'Information'},
  2: {tone: 'warning', label: 'Warning'},
  3: {tone: 'error', label: 'Error'}
};

const LOG_DATA = [
  ['06:41:22', 1, 'FeedApi', 'getUserFeed', 'Ranked 6 cards for user 3f9c… in 412 ms [ms=412]'],
  ['06:41:21', 2, 'Intents', 'fetchIntents', 'Personalization service returned 401; continuing without intent matching'],
  ['06:41:20', 3, 'TmsClient', 'fetchTasksForUser', 'Task service timeout after 5000 ms for user 3f9c… [ms=5000]'],
  ['06:40:58', 1, 'InsightRefresh', 'publish', 'Published generation 1842 · data through 06:26 UTC'],
  ['06:40:12', 0, 'TraceApi', 'conversationTrace', 'Trace shaped: 17 messages, 1 run, 11 steps, 9 generations'],
  ['06:39:47', 2, 'InsightRefresh', 'readReport', 'Snapshot lag 14 min exceeds 10 min threshold; marking stale'],
  ['06:35:03', 1, 'Exposure', 'record', 'Recorded 4 exposures for widget learning_credits'],
  ['06:31:44', 0, 'Scoring', 'computeFinal', 'core=74.0 fatigue=0 boost=8 final=82.0 for candidate LCA0362188'],
  ['06:30:10', 1, 'Logs', 'telemetry', 'Telemetry cache refreshed: 1,000 rows, mean 182 ms [ms=38]'],
  ['06:22:51', 3, 'Quality', 'evaluate', 'Monitor "Tool error rate" failed: snapshot older than ten minutes'],
  ['06:15:09', 1, 'FeedApi', 'getUserFeed', 'Ranked 5 cards for user a71e… in 388 ms [ms=388]'],
  ['06:02:37', 2, 'TmsClient', 'fetchTasksForUser', 'Retrying after HTTP 429 (attempt 2 of 3)']
];

export const LOG_COLUMNS = [
  {key: 'created', label: 'Created', type: 'mono', sortable: true, firstDir: 'desc', width: 170, rowHeader: true},
  {key: 'level', label: 'Level', type: 'badge', sortable: true, firstDir: 'desc', badgeMap: LOG_LEVELS, width: 110},
  {key: 'module', label: 'Module', type: 'text', width: 170},
  {key: 'method', label: 'Method', type: 'text', width: 170},
  {key: 'message', label: 'Message', type: 'text', sortable: true}
];

export const LOG_ROWS = LOG_DATA.map(([time, level, module, method, message], index) => ({
  id: `log-${index}`,
  created: `2026-12-18 ${time}`,
  level,
  module,
  method,
  message
}));

// Analytics board: agents table with cohort totals (Analytics.dc.html, `agentRows`).
export const AGENT_COLUMNS = [
  {key: 'name', label: 'Agent', type: 'text', rowHeader: true},
  {key: 'conv', label: 'Conversations', type: 'number', format: 'integer', align: 'end'},
  {key: 'runs', label: 'Runs started', type: 'number', format: 'integer', align: 'end'},
  {key: 'done', label: 'Completed', type: 'number', format: 'integer', align: 'end'},
  {key: 'failed', label: 'Failed', type: 'number', format: 'integer', align: 'end'},
  {key: 'median', label: 'Median duration', type: 'number', format: 'duration', align: 'end'}
];

export const AGENT_ROWS = [
  {id: 'cx', name: 'MyNow Hub CX Agent', conv: 1129, runs: 1402, done: 1339, failed: 46, median: 7200},
  {id: 'retriever', name: 'Resolution Retriever', conv: 693, runs: 749, done: 716, failed: 18, median: 5900},
  {id: 'summarizer', name: 'Case Summarizer', conv: 214, runs: 131, done: 120, failed: 6, median: 9800},
  {id: 'finder', name: 'Knowledge Finder', conv: 156, runs: 71, done: 68, failed: 3, median: 4100},
  {id: 'survey', name: 'Survey Agent', conv: 88, runs: 38, done: 38, failed: 0, median: 1200},
  {id: 'triage', name: 'Triage Agent (shared or historical)', conv: 64, runs: 24, done: 20, failed: 4, median: 3300}
];

export const AGENT_FOOTER = {name: 'Cohort total', conv: 1822, runs: 2415, done: 2301, failed: 77, median: 6800};

// Analytics board: tools table (Analytics.dc.html, `tools`); also used for zebra striping.
export const TOOL_COLUMNS = [
  {key: 'name', label: 'Tool', type: 'text', rowHeader: true},
  {key: 'count', label: 'Executions', type: 'number', format: 'integer', align: 'end'},
  {key: 'errors', label: 'Errors', type: 'number', format: 'integer', align: 'end'},
  {key: 'rate', label: 'Error rate', type: 'number', format: 'percent', align: 'end'},
  {key: 'avg', label: 'Avg', type: 'number', format: 'duration', align: 'end'},
  {key: 'p95', label: 'P95', type: 'number', format: 'duration', align: 'end'},
  {key: 'err', label: 'Top error', type: 'text', truncate: 240}
];

export const TOOL_ROWS = [
  {id: 'gsdr', name: 'GSDR AI search tool', count: 556, errors: 41, rate: 0.074, avg: 1800, p95: 6200, err: 'Timeout after 5000 ms calling search-host/v2/query'},
  {id: 'support', name: 'Check if current user is from support', count: 1904, errors: 12, rate: 0.006, avg: 210, p95: 480, err: 'User record not found'},
  {id: 'choice', name: 'Present resolution choice', count: 1488, errors: 0, rate: 0, avg: 95, p95: 220, err: null},
  {id: 'ces', name: 'CES survey', count: 812, errors: 3, rate: 0.004, avg: 120, p95: 310, err: 'Survey already answered'},
  {id: 'attachment', name: 'Load attachment', count: 204, errors: 11, rate: 0.054, avg: 2400, p95: 8900, err: 'Attachment exceeds the 25 MB limit'},
  {id: 'instance', name: 'Link case instance', count: 131, errors: 2, rate: 0.015, avg: 640, p95: 1400, err: 'Instance not linked to case CS9775757'},
  {id: 'watchlist', name: 'Add to case watchlist', count: 97, errors: 0, rate: 0, avg: 380, p95: 720, err: null}
];
