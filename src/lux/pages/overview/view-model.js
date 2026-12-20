// Maps the overview result and URL state to the overview template's data. Pure:
// no AIUX or lit imports, so node:test loads it. Composed text comes from the
// messages object the page passes in (messages.js).
import {rangeDays, rangeFromParam, rangePresets} from '../../data/range.js';

const DEFAULT_RANGE = 'last-28';
const USERS = ['all', 'internal', 'external', 'unknown'];
const TARGET = 80;
const SIGNALS = 4;
const HEALTH_KEYS = ['reliability', 'resolution', 'engagement', 'costEfficiency'];
const MODEL_COLORS = {
  large: 'var(--dbp-series-1)',
  small: 'var(--dbp-series-2)',
  embedding: 'var(--dbp-series-3)',
  guardrail: 'var(--color-border-default)'
};
const DAY_MS = 86_400_000;
const LAG_WARNING_MINUTES = 10;

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const addDays = (iso, count) => new Date(Date.parse(iso) + count * DAY_MS).toISOString().slice(0, 10);

/**
 * Change between the current and previous value, or null when there is no
 * baseline. mode: 'percent' (relative change), 'points' (ratio change in points)
 * or 'duration' / 'integer' (absolute change).
 * The value is a magnitude, because the delta-indicator prints it and shows the
 * direction as an arrow (a sign would print twice). With `signed`, the value keeps
 * its sign, because the share-breakdown total and the health card build the
 * "+" prefix from the sign of `delta.value`.
 */
function change(current, previous, messages, days, mode, goodWhenUp = true, signed = false) {
  if (!isNumber(current) || !isNumber(previous) || previous === 0) return null;
  const diff = current - previous;
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  const sentiment = diff === 0 ? 'neutral' : diff > 0 === goodWhenUp ? 'good' : 'bad';
  const scaled = mode === 'percent' ? diff / previous : mode === 'points' ? diff * 100 : diff;
  const value = signed ? scaled : Math.abs(scaled);
  const format = mode === 'percent' || mode === 'points' || mode === 'duration' ? mode : 'integer';
  return {value, format, direction, sentiment, comparison: messages.comparedWith(days)};
}

function outcomeBadge(outcome, messages) {
  if (outcome === 'resolved') return {tone: 'success', label: messages.recent.outcomes.resolved};
  if (outcome === 'failed') return {tone: 'error', label: messages.recent.outcomes.failed};
  return {tone: 'info', label: messages.recent.outcomes.open};
}

/**
 * Overview template data.
 * @param {object|null} result loadOverview() result, or null before a first result
 * @param {{range?: string, users?: string, compare?: boolean}} state URL state plus the page's compare choice
 * @param {object} messages messages() from messages.js (or a stub with the same shape)
 * @param {{basePath?: string, error?: boolean}} [options] error is true when the last load failed with no result;
 *   a missing result with no error is the first load (loading)
 */
export function toOverviewData(result, state = {}, messages, {basePath = '', error = false} = {}) {
  const range = rangeFromParam(state.range ?? DEFAULT_RANGE);
  const days = rangeDays(range);
  const users = USERS.includes(state.users) ? state.users : 'all';
  const compare = state.compare !== false;
  const href = (path) => `${basePath}${path}`;
  const delta = (current, previous, mode, goodWhenUp, signed = false) =>
    compare ? change(current, previous, messages, days, mode, goodWhenUp, signed) : null;

  const hasResult = Boolean(result);
  const hasData = hasResult && isNumber(result.kpis?.conversations?.value) && result.kpis.conversations.value > 0;
  // Without a result the sections show loading (first load) or error; with one, empty means no traffic.
  const missing = hasResult ? null : error ? 'error' : 'loading';
  const dataState = missing ?? (hasData ? 'ready' : 'empty');
  const listState = missing ?? 'ready';
  const series = hasData ? result.series ?? {} : {};
  const kpis = result?.kpis ?? {};

  const freshness = result?.freshness ?? null;
  const lag = freshness?.lagMinutes ?? 0;
  let status = null;
  if (hasResult && error) {
    status = {tone: 'error', label: messages.refreshFailed};
  } else if (freshness) {
    status =
      lag > LAG_WARNING_MINUTES
        ? {tone: 'warning', label: messages.statusDelayed, href: href('/logs')}
        : {tone: 'success', label: messages.statusCurrent, href: href('/logs')};
  }

  const appliedCount =
    (range.dynamicTimeRange !== DEFAULT_RANGE ? 1 : 0) + (users !== 'all' ? 1 : 0) + (compare ? 0 : 1);
  const periodText = compare
    ? messages.periodText(range.start, range.end, addDays(range.start, -days), addDays(range.start, -1))
    : messages.periodOnlyText(range.start, range.end);

  const kpiItem = ({label, value, format, delta: change_ = null, sub = '', trend = [], tone, linkLabel, path}) => ({
    label,
    value: hasData ? value : null,
    format,
    delta: hasData ? change_ : null,
    sub: hasData ? sub : '',
    trend: hasData ? trend : [],
    trendTone: tone,
    link: hasData ? {label: linkLabel, href: href(path)} : null,
    help: {heading: label, body: messages.help.body}
  });

  const conversations = kpis.conversations ?? {};
  const runs = kpis.runs ?? {};
  const failure = kpis.failureRate ?? {};
  const duration = kpis.duration ?? {};
  const kpiItems = [
    kpiItem({
      label: messages.kpi.conversations,
      value: conversations.value,
      format: 'integer',
      delta: delta(conversations.value, conversations.previous, 'percent', true),
      sub: messages.activeUsers(conversations.activeUsers ?? 0),
      trend: series.conversations ?? [],
      tone: 'series-1',
      linkLabel: messages.linkRecords,
      path: '/records'
    }),
    kpiItem({
      label: messages.kpi.runs,
      value: runs.value,
      format: 'integer',
      delta: delta(runs.value, runs.previous, 'percent', true),
      sub: messages.completed(runs.completed ?? 0),
      trend: series.runs ?? [],
      tone: 'series-1',
      linkLabel: messages.linkRecords,
      path: '/records'
    }),
    kpiItem({
      label: messages.kpi.failureRate,
      value: failure.value,
      format: 'percent',
      delta: delta(failure.value, failure.previous, 'points', false),
      sub: messages.failedCount(failure.failed ?? 0),
      trend: (series.failureRate ?? []).map((rate) => rate * 100),
      tone: 'critical',
      linkLabel: messages.linkErrors,
      path: '/logs?level=Error'
    }),
    kpiItem({
      label: messages.kpi.duration,
      value: duration.value,
      format: 'duration',
      delta: delta(duration.value, duration.previous, 'duration', false),
      sub: messages.p95(duration.p95 ?? 0),
      trend: series.durations ?? [],
      tone: 'series-7',
      linkLabel: messages.linkRecords,
      path: '/records'
    })
  ];

  // Trend: runs with failures on a strip, and the previous period when compare is on.
  const runsSeries = series.runs ?? [];
  const failedSeries = series.failed ?? [];
  const previousRuns = compare && hasData ? series.previousRuns ?? null : null;
  const legend = [
    {label: messages.trend.legendRuns, color: 'var(--dbp-series-1)'},
    {label: messages.trend.legendFailures, color: 'var(--dbp-status-critical)'}
  ];
  const chartSeries = [{label: messages.trend.legendRuns, values: runsSeries, tone: 'series-1', area: true}];
  if (previousRuns) {
    legend.push({label: messages.trend.legendPrevious, color: 'var(--dbp-series-2)'});
    chartSeries.push({label: messages.trend.legendPrevious, values: previousRuns, tone: 'series-2'});
  }
  const peak = Math.max(0, ...runsSeries, ...(previousRuns ?? []));
  const rows = hasData
    ? (series.dates ?? [])
        .map((date, i) => ({
          id: date,
          date,
          runs: runsSeries[i],
          failed: failedSeries[i],
          rate: runsSeries[i] ? failedSeries[i] / runsSeries[i] : 0
        }))
        .reverse()
    : [];

  // Health: the score and its sub-scores; the delta needs compare on and a previous score.
  const health = hasData ? result.health : null;
  const healthStatus = health
    ? health.score >= TARGET
      ? {tone: 'success', label: messages.health.healthy}
      : {tone: 'warning', label: messages.health.belowTarget}
    : null;

  // Summaries: agents, model cost and outcomes.
  const agents = hasData ? result.summaries?.agents ?? [] : [];
  const models = hasData ? result.summaries?.models ?? [] : [];
  const outcomes = hasData ? result.summaries?.outcomes ?? {} : {};
  const answered = outcomes.answered ?? 0;
  const resolved = outcomes.resolved ?? 0;

  // Attention: each raw item becomes an activity item with its own text and action.
  const attentionItem = (item) => {
    if (item.id === 'tool-error') {
      return {
        id: item.id,
        title: messages.attention.toolTitle(item.rate, item.tool),
        meta: messages.attention.toolMeta(item.thresholdPercent, item.days, item.errors, item.executions),
        icon: {name: 'lightning', tone: 'error'},
        action: {label: messages.attention.investigate, href: href('/analytics?tab=tools')}
      };
    }
    if (item.id === 'snapshot') {
      return {
        id: item.id,
        title: messages.attention.snapshotTitle(item.lagMinutes),
        meta: messages.attention.snapshotMeta,
        icon: {name: 'clock', tone: 'warning'},
        action: {label: messages.attention.details, href: href('/logs')}
      };
    }
    if (item.id === 'intent') {
      return {
        id: item.id,
        title: messages.attention.intentTitle(item.users),
        meta: messages.attention.intentMeta,
        icon: {name: 'user', tone: 'warning'},
        action: {label: messages.attention.openFeed, href: href('/feed')}
      };
    }
    if (item.id === 'widgets') {
      return {
        id: item.id,
        title: messages.attention.widgetsTitle(item.names.length, item.days),
        meta: messages.attention.widgetsMeta(item.names[0], item.names[1]),
        icon: {name: 'circle-info', tone: 'info'},
        action: {label: messages.attention.leaderboard, href: href('/leaderboard')}
      };
    }
    return null;
  };
  const attentionItems = hasData ? (result.attention ?? []).map(attentionItem).filter(Boolean) : [];

  const recentItems = hasData
    ? (result.recent ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        href: href(`/records/${encodeURIComponent(item.id)}`),
        meta: messages.recent.conversationMeta(item.user, item.agent),
        time: item.time,
        badge: outcomeBadge(item.outcome, messages)
      }))
    : [];

  return {
    header: {
      eyebrow: messages.eyebrow,
      heading: messages.title,
      lead: messages.lead,
      caption: freshness ? messages.dataThrough(freshness.asOf) : '',
      status
    },
    filters: {
      range,
      presets: rangePresets(messages.presets),
      selects: [
        {
          id: 'cohort',
          label: messages.usersLabel,
          value: users,
          options: USERS.map((value) => ({value, label: messages.cohortOptions[value]}))
        }
      ],
      compare,
      compareLabel: messages.compareLabel,
      refreshLabel: messages.refreshLabel,
      appliedCount,
      status: '',
      periodText
    },
    kpis: {state: listState, items: kpiItems},
    trend: {
      state: dataState,
      heading: messages.trend.heading,
      description: messages.trend.description,
      view: 'chart',
      label: messages.trend.label,
      legend,
      average: true,
      dates: hasData ? series.dates ?? [] : [],
      series: hasData ? chartSeries : [],
      strip: hasData ? {label: messages.trend.legendFailures, values: failedSeries, tone: 'error', valueLabel: messages.trend.legendFailures} : null,
      yMax: Math.max(10, Math.ceil((peak * 1.2) / 10) * 10),
      table: {
        caption: messages.trend.tableCaption,
        columns: [
          {key: 'date', label: messages.trend.columns.date, type: 'text'},
          {key: 'runs', label: messages.trend.columns.runs, type: 'number', align: 'end'},
          {key: 'failed', label: messages.trend.columns.failed, type: 'number', align: 'end'},
          {key: 'rate', label: messages.trend.columns.rate, type: 'number', format: 'percent', align: 'end'}
        ],
        rows
      }
    },
    health: {
      state: dataState,
      heading: messages.health.heading,
      description: messages.health.description(SIGNALS, TARGET),
      score: health ? health.score : null,
      target: TARGET,
      delta: health ? delta(health.score, health.previous, 'integer', true, true) : null,
      status: healthStatus,
      subscores: health
        ? HEALTH_KEYS.map((key) => ({label: messages.health.subscores[key], value: health.subscores[key]}))
        : [],
      linkLabel: '',
      href: ''
    },
    summaries: {
      topAgents: {
        state: dataState,
        heading: messages.topAgents.heading,
        description: messages.topAgents.description,
        items: agents.map((agent) => ({label: agent.name, value: agent.value})),
        link: agents.length ? {label: messages.topAgents.all(agents.length), href: href('/analytics?tab=agents')} : null
      },
      modelCost: {
        state: dataState,
        heading: messages.modelCost.heading,
        description: messages.modelCost.description,
        badge: {tone: 'neutral', label: messages.modelCost.estimate},
        total: hasData
          ? {
              value: models.reduce((sum, model) => sum + (model.cost ?? 0), 0),
              format: 'currency',
              // Cost up is bad. Signed: share-breakdown prints the sign, so a fall reads "-7.1%".
              delta: delta(
                models.reduce((sum, model) => sum + (model.cost ?? 0), 0),
                result.summaries?.previousCost,
                'percent',
                false,
                true
              )
            }
          : null,
        legend: 'table',
        barSize: 'sm',
        segments: models.map((model) => ({
          label: messages.modelCost.labels[model.id],
          value: model.cost,
          valueText: messages.modelCost.money(model.cost),
          meta: messages.modelCost.tokens(model.tokens),
          color: MODEL_COLORS[model.id]
        })),
        note: models.some((model) => !model.priced) ? {tone: 'warning', text: messages.modelCost.noPriceNote} : null
      },
      outcomes: {
        state: dataState,
        heading: messages.outcomes.heading,
        description: messages.outcomes.description(answered),
        total: answered ? {value: resolved / answered, format: 'percent', label: messages.outcomes.resolvedRate, tone: 'success'} : null,
        legend: 'grid',
        barSize: 'xl',
        segments: hasData
          ? [
              {label: messages.outcomes.labels.resolved, value: resolved, color: 'var(--dbp-series-3)'},
              {label: messages.outcomes.labels.createCase, value: outcomes.createCase ?? 0, color: 'var(--dbp-series-4)'},
              {label: messages.outcomes.labels.notResolved, value: outcomes.notResolved ?? 0, color: 'var(--dbp-series-8)'},
              {label: messages.outcomes.labels.noAction, value: outcomes.noAction ?? 0, color: 'var(--color-border-default)'}
            ]
          : []
      }
    },
    attention: {
      state: listState,
      heading: messages.attention.heading,
      badge: attentionItems.length ? {tone: 'error', label: messages.attention.openCount(attentionItems.length)} : null,
      emptyText: messages.attention.emptyText,
      items: attentionItems
    },
    recent: {
      state: listState,
      heading: messages.recent.heading,
      link: hasData ? {label: messages.recent.viewAll, href: href('/records')} : null,
      emptyText: messages.recent.emptyText,
      items: recentItems
    }
  };
}
