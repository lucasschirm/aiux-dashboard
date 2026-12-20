// Mock dataset for the Analytics page. Pure: no AIUX imports, no clocks.
//
// The figures are the Analytics board's: the 28-day, all-users period. The
// service scales the volumes to the requested period and cohort (see
// analytics-service.js); rates, durations and labels stay as the board shows
// them. Agent and tool names are data and are not translated.

/** Length of the period the board figures describe. */
export const BASE_DAYS = 28;

/** Share of the all-users volume each cohort accounts for. */
export const COHORT_SHARE = Object.freeze({all: 1, internal: 0.62, external: 0.38, unknown: 0.04});

/** The unknown cohort is only resolved from this many days of history; shorter periods have no unknown users. */
export const UNKNOWN_MIN_DAYS = 14;

/** Agent behind each flow's engagement tile. */
export const FLOW_AGENTS = Object.freeze({flow1: 'Resolution Retriever', flow2: 'MyNow Hub CX Agent'});

/** Open data-quality notices (not scaled: they describe the pipeline, not the period). */
export const DATA_NOTICES = 2;

/** Tool executions that ran in shared or no-run plans, for the 28-day period. */
export const BASE_SHARED_EXECUTIONS = 412;

/** Cohort-wide median duration for the agents footer, in milliseconds (a median, so it is not scaled). */
export const FOOTER_MEDIAN = 6800;

/** Board figures for the overview tab, all users, 28 days. */
export const BASE_OVERVIEW = Object.freeze({
  activeUsers: 39,
  flowUsers: 30,
  flow1Starts: 693,
  flow2Starts: 1129,
  // Questions answered by typing instead of a button choice.
  typedInstead: 80,
  questions: Object.freeze({asked: 749, answered: 733, resolved: 249, createCase: 29, notResolved: 15, noAction: 440}),
  // Per-source rates are shares of that source's answered questions. Null means the board shows a dash.
  sources: Object.freeze([
    Object.freeze({id: 'similar', questions: 302, rates: Object.freeze({resolved: 0.34, createCase: 0.04, notResolved: 0, noAction: 0.62})}),
    Object.freeze({id: 'knowledge', questions: 250, rates: Object.freeze({resolved: 0.36, createCase: 0.05, notResolved: 0, noAction: 0.59})}),
    Object.freeze({id: 'additional', questions: 181, rates: Object.freeze({resolved: 0.32, createCase: 0.02, notResolved: 0.08, noAction: 0.59})}),
    Object.freeze({id: 'none', questions: 16, rates: Object.freeze({resolved: null, createCase: 0.56, notResolved: null, noAction: null})})
  ]),
  topics: Object.freeze({overview: 1022, awaiting: 0, solution: 26, link: 30, watch: 35}),
  outcomes: Object.freeze({viewedOnly: 950, narrowed: 0, summarized: 37, redirected: 32, both: 3}),
  funnels: Object.freeze({
    solution: Object.freeze({accept: Object.freeze([26, 21, 12, 11]), reject: Object.freeze([26, 21, 5, 3])}),
    link: Object.freeze({flow: Object.freeze([30, 24, 15, 13]), verify: Object.freeze([15, 13, 1, 1])}),
    watch: Object.freeze({flow: Object.freeze([35, 31, 22, 20]), verify: Object.freeze([22, 20, 1, 1])})
  })
});

/** Board figures for the agents tab. `distinct` is distinct conversations: agent counts overlap. */
export const BASE_AGENTS = Object.freeze({
  distinct: 1822,
  rows: Object.freeze([
    Object.freeze({id: 'cx', name: 'MyNow Hub CX Agent', conv: 1129, runs: 1402, done: 1339, failed: 46, median: 7200}),
    Object.freeze({id: 'retriever', name: 'Resolution Retriever', conv: 693, runs: 749, done: 716, failed: 18, median: 5900}),
    Object.freeze({id: 'summarizer', name: 'Case Summarizer', conv: 214, runs: 131, done: 120, failed: 6, median: 9800}),
    Object.freeze({id: 'finder', name: 'Knowledge Finder', conv: 156, runs: 71, done: 68, failed: 3, median: 4100}),
    Object.freeze({id: 'survey', name: 'Survey Agent', conv: 88, runs: 38, done: 38, failed: 0, median: 1200}),
    Object.freeze({id: 'triage', name: 'Triage Agent (shared or historical)', conv: 64, runs: 24, done: 20, failed: 4, median: 3300})
  ])
});

/** Board figures for the tools tab. Durations are per execution and are not scaled. */
export const BASE_TOOLS = Object.freeze({
  rows: Object.freeze([
    Object.freeze({id: 'gsdr', name: 'GSDR AI search tool', count: 556, errors: 41, avg: 1800, p95: 6200, err: 'Timeout after 5000 ms calling search-host/v2/query'}),
    Object.freeze({id: 'support', name: 'Check if current user is from support', count: 1904, errors: 12, avg: 210, p95: 480, err: 'User record not found'}),
    Object.freeze({id: 'choice', name: 'Present resolution choice', count: 1488, errors: 0, avg: 95, p95: 220, err: null}),
    Object.freeze({id: 'ces', name: 'CES survey', count: 812, errors: 3, avg: 120, p95: 310, err: 'Survey already answered'}),
    Object.freeze({id: 'attachment', name: 'Load attachment', count: 204, errors: 11, avg: 2400, p95: 8900, err: 'Attachment exceeds the 25 MB limit'}),
    Object.freeze({id: 'instance', name: 'Link case instance', count: 131, errors: 2, avg: 640, p95: 1400, err: 'Instance not linked to case CS9775757'}),
    Object.freeze({id: 'watchlist', name: 'Add to case watchlist', count: 97, errors: 0, avg: 380, p95: 720, err: null})
  ])
});
