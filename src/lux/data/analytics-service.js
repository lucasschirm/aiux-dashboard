// Mock service for the Analytics page. Every call answers all three sections
// (overview, agents, tools) for one period and cohort, so the tabs switch
// without a reload. Pure apart from the latency hook; no clocks, so results are
// deterministic for equal inputs.
import {mockLatency} from './mock/latency.js';
import {rangeDays} from './range.js';
import {
  BASE_AGENTS,
  BASE_DAYS,
  BASE_OVERVIEW,
  BASE_SHARED_EXECUTIONS,
  BASE_TOOLS,
  COHORT_SHARE,
  DATA_NOTICES,
  FLOW_AGENTS,
  FOOTER_MEDIAN,
  UNKNOWN_MIN_DAYS
} from './analytics-mock.js';

/** Share of the all-users volume for a cohort; the unknown cohort has no users in short periods. */
function cohortShare(cohort, days) {
  if (cohort === 'unknown' && days < UNKNOWN_MIN_DAYS) return 0;
  return COHORT_SHARE[cohort] ?? COHORT_SHARE.all;
}

const scaled = (value, scale) => Math.round(value * scale);

function overview(scale) {
  const {questions, sources, topics, outcomes, funnels} = BASE_OVERVIEW;
  const sourceRows = sources.map((source) => ({
    id: source.id,
    questions: scaled(source.questions, scale),
    rates: source.rates
  }));
  return {
    activeUsers: scaled(BASE_OVERVIEW.activeUsers, scale),
    flowUsers: scaled(BASE_OVERVIEW.flowUsers, scale),
    flow1Starts: scaled(BASE_OVERVIEW.flow1Starts, scale),
    flow2Starts: scaled(BASE_OVERVIEW.flow2Starts, scale),
    typedInstead: scaled(BASE_OVERVIEW.typedInstead, scale),
    flowAgents: FLOW_AGENTS,
    notices: DATA_NOTICES,
    questions: {
      asked: scaled(questions.asked, scale),
      answered: scaled(questions.answered, scale),
      resolved: scaled(questions.resolved, scale),
      createCase: scaled(questions.createCase, scale),
      notResolved: scaled(questions.notResolved, scale),
      noAction: scaled(questions.noAction, scale)
    },
    sources: sourceRows,
    topics: Object.fromEntries(Object.entries(topics).map(([id, count]) => [id, scaled(count, scale)])),
    outcomes: Object.fromEntries(Object.entries(outcomes).map(([id, count]) => [id, scaled(count, scale)])),
    funnels: {
      solution: {
        accept: funnels.solution.accept.map((value) => scaled(value, scale)),
        reject: funnels.solution.reject.map((value) => scaled(value, scale))
      },
      link: {
        flow: funnels.link.flow.map((value) => scaled(value, scale)),
        verify: funnels.link.verify.map((value) => scaled(value, scale))
      },
      watch: {
        flow: funnels.watch.flow.map((value) => scaled(value, scale)),
        verify: funnels.watch.verify.map((value) => scaled(value, scale))
      }
    }
  };
}

function agents(scale, empty) {
  const rows = empty
    ? []
    : BASE_AGENTS.rows.map((row) => ({
        id: row.id,
        name: row.name,
        conv: scaled(row.conv, scale),
        runs: scaled(row.runs, scale),
        done: scaled(row.done, scale),
        failed: scaled(row.failed, scale),
        // A median per run does not grow with volume.
        median: row.median
      }));
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
  return {
    distinct: scaled(BASE_AGENTS.distinct, scale),
    footer: empty
      ? null
      : {conv: scaled(BASE_AGENTS.distinct, scale), runs: sum('runs'), done: sum('done'), failed: sum('failed'), median: FOOTER_MEDIAN},
    rows
  };
}

function tools(scale, empty) {
  const rows = empty
    ? []
    : BASE_TOOLS.rows.map((row) => ({
        id: row.id,
        name: row.name,
        count: scaled(row.count, scale),
        errors: scaled(row.errors, scale),
        // Durations per execution do not grow with volume.
        avg: row.avg,
        p95: row.p95,
        err: row.err
      }));
  const executions = rows.reduce((total, row) => total + row.count, 0);
  return {
    executions,
    shared: Math.min(scaled(BASE_SHARED_EXECUTIONS, scale), executions),
    rows
  };
}

/**
 * Loads the three Analytics sections for one period and cohort. `tab` is part
 * of the page contract but does not change the result: every section is
 * returned, so switching tabs needs no reload from the service. An unknown
 * cohort in a period shorter than UNKNOWN_MIN_DAYS has no data; `empty` is then
 * true and every count is zero.
 * @param {{tab?: string, range: {start: string, end: string}, users: string}} query
 * @returns {Promise<{cohort: string, days: number, empty: boolean, overview: object, agents: object, tools: object}>}
 */
export async function loadAnalytics({range, users} = {}) {
  await mockLatency();
  const cohort = Object.hasOwn(COHORT_SHARE, users) ? users : 'all';
  const days = rangeDays(range) || BASE_DAYS;
  const scale = (days / BASE_DAYS) * cohortShare(cohort, days);
  const empty = scale === 0;
  return {
    cohort,
    days,
    empty,
    overview: empty ? emptyOverview() : overview(scale),
    agents: agents(scale, empty),
    tools: tools(scale, empty)
  };
}

// Every count zero, with the same keys as overview(): the view model reads one shape.
function emptyOverview() {
  const base = overview(1);
  return {
    ...base,
    activeUsers: 0,
    flowUsers: 0,
    flow1Starts: 0,
    flow2Starts: 0,
    typedInstead: 0,
    questions: Object.fromEntries(Object.keys(base.questions).map((key) => [key, 0])),
    sources: base.sources.map((source) => ({...source, questions: 0})),
    topics: Object.fromEntries(Object.keys(base.topics).map((key) => [key, 0])),
    outcomes: Object.fromEntries(Object.keys(base.outcomes).map((key) => [key, 0])),
    funnels: {
      solution: {accept: [0, 0, 0, 0], reject: [0, 0, 0, 0]},
      link: {flow: [0, 0, 0, 0], verify: [0, 0, 0, 0]},
      watch: {flow: [0, 0, 0, 0], verify: [0, 0, 0, 0]}
    }
  };
}
