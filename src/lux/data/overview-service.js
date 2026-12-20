// Overview queries: aggregate the mock's daily traffic over a range and cohort,
// with the previous period when compare is on. Each call awaits mockLatency()
// once. Nothing reads the clock: the window comes from the caller's range.
import {mockLatency} from './mock/latency.js';
import {rangeDays} from './range.js';
import {AGENT_NAMES, CONVERSATIONS} from './conversations-mock.js';
import {
  AGENTS,
  COHORTS,
  COHORT_MEMBERS,
  MODELS,
  NEVER_SHOWN_WIDGETS,
  SNAPSHOT_AS_OF,
  SNAPSHOT_LAG_MINUTES,
  TOOL_NAME,
  dateOfDay,
  dayIndexOf,
  dayRecord
} from './overview-mock.js';

const TOOL_THRESHOLD = 0.05;
const RECENT_LIMIT = 5;
const OUTCOME_OF_STATE = {open: 'open', completed: 'resolved', faulted: 'failed'};
const INTENT_USERS_CAP = 3;

const cohortsFor = (users) => (COHORT_MEMBERS.includes(users) ? [users] : COHORT_MEMBERS);

function emptyTotals() {
  return {
    conversations: 0,
    runs: 0,
    failed: 0,
    toolExecutions: 0,
    toolErrors: 0,
    durationRuns: 0,
    p95Runs: 0,
    answered: 0,
    resolved: 0,
    createCase: 0,
    notResolved: 0,
    noAction: 0,
    activeUsers: 0,
    usersInScope: 0,
    agents: AGENTS.map(() => 0),
    models: MODELS.map(() => ({cost: 0, tokens: 0}))
  };
}

// Sums the days from startIndex to endIndex (inclusive) over the cohorts. The
// series covers every day of the window, with zeros outside the dataset, so a
// previous period lines up with the current one day for day.
function aggregate(startIndex, endIndex, cohorts) {
  const totals = emptyTotals();
  const series = {dates: [], conversations: [], runs: [], failed: [], durations: [], failureRate: []};
  const cohortConversations = Object.fromEntries(cohorts.map((cohort) => [cohort, 0]));

  for (let index = startIndex; index <= endIndex; index += 1) {
    const day = {conversations: 0, runs: 0, failed: 0, durationRuns: 0};
    series.dates.push(dateOfDay(index));
    for (const cohort of cohorts) {
      const record = dayRecord(index, cohort);
      if (!record) continue;
      cohortConversations[cohort] += record.conversations;
      totals.conversations += record.conversations;
      totals.runs += record.runs;
      totals.failed += record.failed;
      totals.toolExecutions += record.toolExecutions;
      totals.toolErrors += record.toolErrors;
      totals.durationRuns += record.durationMs * record.runs;
      totals.p95Runs += record.p95Ms * record.runs;
      totals.answered += record.answered;
      totals.resolved += record.resolved;
      totals.createCase += record.createCase;
      totals.notResolved += record.notResolved;
      totals.noAction += record.noAction;
      record.agents.forEach((count, i) => {
        totals.agents[i] += count;
      });
      record.models.forEach((model, i) => {
        totals.models[i].cost += model.cost;
        totals.models[i].tokens += model.tokens;
      });
      day.conversations += record.conversations;
      day.runs += record.runs;
      day.failed += record.failed;
      day.durationRuns += record.durationMs * record.runs;
    }
    series.conversations.push(day.conversations);
    series.runs.push(day.runs);
    series.failed.push(day.failed);
    series.durations.push(day.runs ? Math.round(day.durationRuns / day.runs) : 0);
    series.failureRate.push(day.runs ? day.failed / day.runs : 0);
  }

  for (const cohort of cohorts) {
    const config = COHORTS[cohort];
    totals.usersInScope += config.users;
    if (cohortConversations[cohort] > 0) totals.activeUsers += Math.round(config.users * config.activeRate);
  }
  return {totals, series};
}

// Headline numbers and the health score of one aggregate. Null when there is no traffic.
function summarise(totals) {
  const failureRate = totals.runs ? totals.failed / totals.runs : null;
  const duration = totals.runs ? Math.round(totals.durationRuns / totals.runs) : null;
  const p95 = totals.runs ? Math.round(totals.p95Runs / totals.runs) : null;
  const costTotal = totals.models.reduce((sum, model) => sum + model.cost, 0);
  let health = null;
  if (totals.conversations > 0) {
    const reliability = Math.round(100 * (1 - failureRate));
    const resolution = totals.answered ? Math.round(100 * (1 - totals.notResolved / totals.answered)) : 0;
    const engagement = totals.usersInScope
      ? Math.min(100, Math.round((100 * totals.activeUsers) / totals.usersInScope))
      : 0;
    const costEfficiency = Math.min(100, Math.max(0, Math.round(100 - (costTotal / totals.conversations) * 100)));
    const score = Math.round(0.4 * reliability + 0.3 * resolution + 0.2 * engagement + 0.1 * costEfficiency);
    health = {score, subscores: {reliability, resolution, engagement, costEfficiency}};
  }
  return {totals, failureRate, duration, p95, health, costTotal};
}

function attentionFor(current, days) {
  const {totals} = current;
  if (totals.conversations === 0) return [];
  const items = [];
  const rate = totals.toolExecutions ? totals.toolErrors / totals.toolExecutions : 0;
  if (rate > TOOL_THRESHOLD) {
    items.push({
      id: 'tool-error',
      tool: TOOL_NAME,
      rate,
      errors: totals.toolErrors,
      executions: totals.toolExecutions,
      thresholdPercent: TOOL_THRESHOLD * 100,
      days
    });
  }
  items.push({id: 'snapshot', lagMinutes: SNAPSHOT_LAG_MINUTES});
  if (totals.activeUsers > 0) {
    items.push({id: 'intent', users: Math.min(INTENT_USERS_CAP, totals.activeUsers)});
  }
  items.push({id: 'widgets', names: [...NEVER_SHOWN_WIDGETS], days});
  return items;
}

// The newest conversations of the selected window, as recent-list items. Read from the
// dataset directly (not through the conversations service), so the overview awaits
// mockLatency once. A conversation is in the window when its last activity falls on
// a UTC day from range.start to range.end, inclusive. The cohort does not filter this
// list: the conversations dataset has no cohort field. The list is empty when the
// overview has no traffic (a cohort with none), and when the window has no conversations.
function recentFor(range, hasTraffic) {
  if (!hasTraffic) return [];
  return CONVERSATIONS.filter((conversation) => {
    const day = conversation.lastAt.slice(0, 10);
    return day >= range.start && day <= range.end;
  })
    .sort((a, b) => (a.lastAt < b.lastAt ? 1 : a.lastAt > b.lastAt ? -1 : 0))
    .slice(0, RECENT_LIMIT)
    .map((conversation) => ({
      id: conversation.id,
      title: conversation.title,
      user: conversation.user,
      agent: conversation.agents[0] ? AGENT_NAMES[conversation.agents[0]] : '',
      outcome: OUTCOME_OF_STATE[conversation.state] ?? 'open',
      time: conversation.lastAt
    }));
}

/**
 * Overview data for a range and cohort.
 * @param {{range: {start: string, end: string, dynamicTimeRange?: string}, users?: string, compare?: boolean}} query
 *   range from rangeFromParam; users is all, internal, external or unknown; compare adds the previous period.
 * @returns {Promise<object>} raw numbers, ratios and ISO dates; the view model formats and composes the text
 */
export async function loadOverview({range, users = 'all', compare = true} = {}) {
  await mockLatency();
  const days = rangeDays(range);
  const cohorts = cohortsFor(users);
  const startIndex = days ? dayIndexOf(range.start) : 0;
  const endIndex = days ? dayIndexOf(range.end) : -1;

  const current = aggregate(startIndex, endIndex, cohorts);
  const now = summarise(current.totals);

  const prior = compare && days ? aggregate(startIndex - days, startIndex - 1, cohorts) : null;
  const previous = prior ? summarise(prior.totals) : null;
  const hasTraffic = now.totals.conversations > 0;
  const outcomes = now.totals;

  return {
    range: {
      start: range?.start ?? '',
      end: range?.end ?? '',
      dynamicTimeRange: range?.dynamicTimeRange ?? '',
      days,
      previous: prior ? {start: dateOfDay(startIndex - days), end: dateOfDay(startIndex - 1)} : null
    },
    users: COHORT_MEMBERS.includes(users) ? users : 'all',
    compare: Boolean(compare),
    kpis: {
      conversations: {
        value: now.totals.conversations,
        previous: previous ? previous.totals.conversations : null,
        activeUsers: now.totals.activeUsers
      },
      runs: {
        value: now.totals.runs,
        previous: previous ? previous.totals.runs : null,
        completed: now.totals.runs - now.totals.failed
      },
      failureRate: {
        value: now.failureRate,
        previous: previous ? previous.failureRate : null,
        failed: now.totals.failed
      },
      duration: {
        value: now.duration,
        previous: previous ? previous.duration : null,
        p95: now.p95
      }
    },
    series: {...current.series, previousRuns: prior ? prior.series.runs : null},
    health: now.health
      ? {
          score: now.health.score,
          previous: previous?.health ? previous.health.score : null,
          subscores: now.health.subscores
        }
      : null,
    summaries: {
      previousCost: previous ? previous.costTotal : null,
      agents: hasTraffic
        ? AGENTS.map((agent, i) => ({name: agent.name, value: now.totals.agents[i]}))
            .filter((agent) => agent.value > 0)
            .sort((a, b) => b.value - a.value)
        : [],
      models: hasTraffic
        ? MODELS.map((model, i) => ({
            id: model.id,
            cost: model.priced ? now.totals.models[i].cost : null,
            tokens: now.totals.models[i].tokens,
            priced: model.priced
          }))
        : [],
      outcomes: {
        answered: outcomes.answered,
        resolved: outcomes.resolved,
        createCase: outcomes.createCase,
        notResolved: outcomes.notResolved,
        noAction: outcomes.noAction
      }
    },
    attention: attentionFor(now, days),
    recent: recentFor(range, hasTraffic),
    freshness: {asOf: SNAPSHOT_AS_OF, lagMinutes: SNAPSHOT_LAG_MINUTES}
  };
}
