// Mock service for the Leaderboard page. One call answers the KPIs, the signal
// funnel, the widget changes, the table rows, the drawer details and the source
// counts for one period, source and filter set. Pure apart from the latency
// hook; no clocks, so results are deterministic for equal inputs.
import {mockLatency} from './mock/latency.js';
import {rangeDays} from './range.js';
import {CHANNEL_SHARES, CHANGES, CHANNELS, RANK_SHARES, SOURCES, WIDGETS, trendFor} from './widgets-mock.js';

const BASE_DAYS = 28;
// Live mode counts shown and engaged signals only; its numbers differ from the sample set.
const LIVE = Object.freeze({shown: 0.93, engagement: 1.06});
// Growth against the previous period, per KPI; the previous value is derived from it.
const GROWTH = Object.freeze({signals: 0.031, reached: 0.04, impressions: 0.039, completions: 0.053});
// Engagement moved by this many ratio points against the previous period.
const ENGAGEMENT_PREVIOUS_GAP = 0.008;
// Share of the signals that reached a user, from the fixture's ratio (27,904 of 40,420).
const REACH_SHARE = 0.69;
// Share of completions that the user finished on their own (no engagement with the card).
const OWN_COMPLETION_SHARE = 0.64;
const EXPIRED_SHARE = 0.06;

const isLive = (source) => source === 'live';
const round = (value, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;
const previousOf = (value, growth) => Math.round(value / (1 + growth));

function dayBefore(iso, days) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
}

function passes(widget, filters) {
  if (filters.type !== 'all' && widget.type !== filters.type) return false;
  if (filters.audience !== 'all' && widget.audience !== filters.audience && widget.audience !== 'all') return false;
  if (filters.sources.length && !filters.sources.includes(widget.source)) return false;
  if (filters.jtbd.length && !filters.jtbd.includes(widget.jtbd)) return false;
  if (widget.test && !filters.test) return false;
  return true;
}

// One widget's numbers for the period: volumes scale with the days, rates stay as they are.
function measure(widget, scale, live) {
  const received = Math.round(widget.received28 * scale);
  const shown = Math.round(widget.shown28 * scale * (live ? LIVE.shown : 1));
  const eng = widget.eng === null ? null : Math.min(1, live ? widget.eng * LIVE.engagement : widget.eng);
  const dismiss = live ? null : widget.dismiss;
  const engaged = eng === null ? 0 : Math.round(shown * eng);
  const dismissed = dismiss === null ? null : Math.round(shown * dismiss);
  return {
    received,
    shown,
    engaged,
    dismissed,
    completed: Math.round(widget.completed28 * scale),
    eng,
    dismiss,
    rank: widget.rank
  };
}

function rowFor(widget, numbers) {
  return {
    id: widget.id,
    name: widget.name,
    key: widget.key,
    type: widget.type,
    source: widget.source,
    health: widget.health,
    received: numbers.received,
    shown: numbers.shown,
    showRate: numbers.received ? numbers.shown / numbers.received : null,
    eng: numbers.eng,
    dismiss: numbers.dismiss,
    completed: numbers.completed,
    rank: numbers.rank,
    trend: trendFor(widget.slope, widget.position),
    engaged: numbers.engaged,
    dismissed: numbers.dismissed,
    boostTier: widget.boostTier
  };
}

// The drawer detail: the widget's lifecycle counts, rank and channel shares. Never-shown widgets have no rank bins or channels.
function detailFor(row, widget) {
  const never = row.shown === 0;
  const lifecycle = never
    ? [
        {key: 'received', value: row.received},
        {key: 'shown', value: 0},
        {key: 'completed', value: 0}
      ]
    : [
        {key: 'received', value: row.received},
        {key: 'shown', value: row.shown},
        {key: 'engaged', value: row.engaged},
        {key: 'completed', value: row.completed},
        ...(row.dismissed === null ? [] : [{key: 'dismissed', value: row.dismissed}])
      ];
  return {
    name: widget.name,
    key: widget.key,
    type: widget.type,
    source: widget.source,
    boostTier: widget.boostTier,
    health: widget.health,
    active: true,
    lifecycle,
    rankAvg: row.rank,
    rankBins: never ? [] : RANK_SHARES.map((value, index) => ({label: index < 8 ? String(index + 1) : '9+', value})),
    engagement: never ? [] : CHANNELS.map((key, index) => ({key, value: CHANNEL_SHARES[index]}))
  };
}

// A delta against the previous period: a ratio change, or points for a rate. Null when either side is missing or zero.
function deltaOf(current, previous, format) {
  if (previous === null || current === null || previous === 0) return null;
  if (format === 'points') {
    const points = (current - previous) * 100;
    return {value: round(points, 1), format: 'points', direction: points >= 0 ? 'up' : 'down', sentiment: 'good'};
  }
  const change = current / previous - 1;
  return {value: round(change, 3), format: 'percent', direction: change >= 0 ? 'up' : 'down', sentiment: 'good'};
}

function kpisFor(totals) {
  const ratio = (part, whole) => (whole > 0 ? part / whole : null);
  const engagement = ratio(totals.engaged, totals.shown);
  const dismissRate = totals.dismissed === null ? null : ratio(totals.dismissed, totals.shown);
  const reached = Math.round(totals.received * REACH_SHARE);
  const engagementPrevious = engagement === null ? null : round(engagement - ENGAGEMENT_PREVIOUS_GAP);
  return [
    {
      key: 'signals',
      value: totals.received,
      format: 'integer',
      delta: deltaOf(totals.received, previousOf(totals.received, GROWTH.signals), 'percent')
    },
    {
      key: 'reached',
      value: reached,
      format: 'integer',
      delta: deltaOf(reached, previousOf(reached, GROWTH.reached), 'percent')
    },
    {
      key: 'impressions',
      value: totals.shown,
      format: 'integer',
      delta: deltaOf(totals.shown, previousOf(totals.shown, GROWTH.impressions), 'percent')
    },
    {
      key: 'engagement',
      value: engagement,
      format: 'percent',
      delta: deltaOf(engagement, engagementPrevious, 'points')
    },
    {
      key: 'completions',
      value: totals.completed,
      format: 'integer',
      delta: deltaOf(totals.completed, previousOf(totals.completed, GROWTH.completions), 'percent')
    },
    {key: 'dismissRate', value: dismissRate, format: 'percent', delta: null}
  ];
}

function funnelFor(totals, live) {
  return {
    steps: [
      {key: 'received', value: totals.received},
      {key: 'shown', value: totals.shown},
      {key: 'engaged', value: totals.engaged},
      {key: 'completed', value: totals.completed}
    ],
    sideTiles: [
      {key: 'ownCompletion', value: Math.round(totals.completed * OWN_COMPLETION_SHARE)},
      {key: 'dismissed', value: live ? null : totals.dismissed},
      {key: 'expired', value: Math.round(totals.shown * EXPIRED_SHARE)},
      {key: 'neverShown', value: Math.max(0, totals.received - totals.shown)},
      {key: 'stillOpen', value: Math.max(0, totals.shown - totals.engaged - (totals.dismissed ?? 0))}
    ]
  };
}

/**
 * Loads the Leaderboard result for one period, source and filter set.
 * @param {{range: {start: string, end: string}, source?: 'sample'|'live', filters?: {
 *   type?: string, audience?: string, sources?: string[], jtbd?: string[], test?: boolean}}} query
 */
export async function loadLeaderboard({range, source = 'sample', filters = {}} = {}) {
  await mockLatency();
  const days = rangeDays(range) || BASE_DAYS;
  const scale = days / BASE_DAYS;
  const live = isLive(source);
  const applied = {
    type: filters.type ?? 'all',
    audience: filters.audience ?? 'all',
    sources: filters.sources ?? [],
    jtbd: filters.jtbd ?? [],
    test: filters.test === true
  };

  const measured = WIDGETS.filter((widget) => passes(widget, applied)).map((widget) => ({
    widget,
    row: rowFor(widget, measure(widget, scale, live))
  }));

  // Counts per source over the widgets the other filters keep, so each source option shows what picking it adds.
  const beforeSources = WIDGETS.filter((widget) => passes(widget, {...applied, sources: []}));
  const sourceCounts = Object.fromEntries(
    SOURCES.map((name) => [name, beforeSources.filter((widget) => widget.source === name).length])
  );

  const totals = measured.reduce(
    (sum, {row}) => ({
      received: sum.received + row.received,
      shown: sum.shown + row.shown,
      engaged: sum.engaged + row.engaged,
      completed: sum.completed + row.completed,
      dismissed: sum.dismissed + (row.dismissed ?? 0)
    }),
    {received: 0, shown: 0, engaged: 0, completed: 0, dismissed: 0}
  );
  const rows = measured.map(({row}) => row);
  const details = Object.fromEntries(measured.map(({widget, row}) => [row.id, detailFor(row, widget)]));
  // The audit history is not filtered by the table: every change inside the window is listed.
  const windowStart = dayBefore(range.end, days - 1);
  const changes = CHANGES.map((change) => ({
    id: change.id,
    title: WIDGETS.find((widget) => widget.key === change.key).name,
    meta: change.meta,
    date: dayBefore(range.end, change.daysBeforeEnd)
  })).filter((change) => change.date >= windowStart);
  const dismissedTotal = live ? null : totals.dismissed;

  return {
    kpis: kpisFor({...totals, dismissed: dismissedTotal}),
    funnel: funnelFor({...totals, dismissed: dismissedTotal}, live),
    changes,
    rows,
    details,
    sourceCounts
  };
}
