// Maps the Leaderboard service result and URL state to the leaderboard-template
// data. Pure: no AIUX or lit imports, so node:test covers it. Text comes from
// the messages object (messages.js); numbers stay raw except where a sentence
// embeds them (share texts, the rank average).
import {encodeConditions} from '../../data/admin-query.js';
import {MOCK_NOW} from '../../data/mock/now.js';
import {DEFAULT_RANGE_TOKEN, rangeDays, rangeFromParam, rangePresets} from '../../data/range.js';
import {HEALTH_KEYS, JTBD, LIVE_SCAN_LIMIT, SOURCES, WIDGET_TYPES} from '../../data/widgets-mock.js';

export const QUICK_FILTERS = Object.freeze(['all', 'healthy', 'under', 'ignored', 'rejected', 'dormant', 'hidden', 'low']);
export const TYPES = Object.freeze(['all', ...WIDGET_TYPES]);
export const AUDIENCE_VALUES = Object.freeze(['external', 'internal', 'all']);
export const JTBD_VALUES = Object.freeze(JTBD);
export const SOURCE_NAMES = SOURCES;
/** Default of every filter URL key except source and widget (the page's schema and clear-filters read these). */
export const DEFAULT_SOURCES = Object.freeze(['Now Learning', 'Customer Service']);
export const DEFAULT_JTBD = Object.freeze(['learn']);
export const FILTER_DEFAULTS = Object.freeze({
  range: DEFAULT_RANGE_TOKEN,
  type: 'all',
  audience: 'external',
  sources: DEFAULT_SOURCES,
  jtbd: DEFAULT_JTBD,
  test: false,
  quick: 'all'
});
/** Ids of the filter-bar controls that are not selects, as the template reports them. */
export const SOURCES_SELECT_ID = 'sources';
export const JTBD_SELECT_ID = 'jtbd';
export const TEST_SELECT_ID = 'testTraffic';

// Tone of each health key, as the template's badges and suggestion alerts read it.
const HEALTH_TONE = Object.freeze({
  healthy: {badge: 'success', suggestion: 'success'},
  under: {badge: 'warning', suggestion: 'warning'},
  ignored: {badge: 'neutral', suggestion: 'info'},
  rejected: {badge: 'error', suggestion: 'error'},
  hidden: {badge: 'neutral', suggestion: 'info'},
  dormant: {badge: 'neutral', suggestion: 'info'},
  low: {badge: 'info', suggestion: 'info'}
});

const DASH = '—';

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

const sortedKey = (values) => [...values].sort().join('\u0000');

// Whether a filter (range, type, audience, sources, JTBD, test traffic or quick filter) is off its default.
// Source mode and the open widget are not filters.
function isFiltered(state) {
  return (
    state.range !== FILTER_DEFAULTS.range ||
    state.type !== FILTER_DEFAULTS.type ||
    state.audience !== FILTER_DEFAULTS.audience ||
    sortedKey(state.sources) !== sortedKey(FILTER_DEFAULTS.sources) ||
    sortedKey(state.jtbd) !== sortedKey(FILTER_DEFAULTS.jtbd) ||
    state.test === true ||
    state.quick !== FILTER_DEFAULTS.quick
  );
}

// The Admin link for one widget: its widget-table record filtered to its key. The Admin query codec writes `field:operator:value`.
export function adminEditHref(basePath, key) {
  const query = encodeConditions([{field: 'key', operator: 'equals', value: key}]);
  return `${basePath}/admin?tab=widgets&query=${encodeURIComponent(query)}`;
}

// A share of the step before it, as text; DASH when that step is empty.
function shareText(value, whole, m, label) {
  if (whole === null || whole === undefined || whole <= 0) return DASH;
  const share = m.fmt.percent(value / whole, 0);
  return label(share);
}

function funnelSteps(funnel, m) {
  const steps = funnel.steps;
  const shareLabels = {shown: m.funnel.shareOfReceived, engaged: m.funnel.shareOfShown, completed: m.funnel.shareOfEngaged};
  return steps.map((step, index) => {
    const previous = index === 0 ? null : steps[index - 1].value;
    // The first step is the whole, unless nothing was received at all.
    const stepText =
      index === 0
        ? step.value > 0 ? m.fmt.percent(1, 0) : DASH
        : shareText(step.value, previous, m, shareLabels[step.key]);
    return {label: m.funnel.steps[step.key], value: step.value, stepText};
  });
}

function detailFor(detail, basePath, m) {
  const health = HEALTH_TONE[detail.health] ? detail.health : 'healthy';
  return {
    name: detail.name,
    key: detail.key,
    type: m.types[detail.type],
    source: detail.source,
    boostTier: detail.boostTier,
    health: {tone: HEALTH_TONE[health].badge, label: m.health[health].label},
    active: detail.active,
    suggestion: {tone: HEALTH_TONE[health].suggestion, text: m.health[health].suggestion},
    lifecycle: detail.lifecycle.map((item) => ({label: m.lifecycle[item.key], value: item.value})),
    rankAvgText: detail.rankAvg === null ? DASH : m.fmt.number(detail.rankAvg, 1),
    rankBins: detail.rankBins,
    engagement: detail.engagement.map((item) => ({label: m.channels[item.key], value: item.value})),
    editHref: adminEditHref(basePath, detail.key)
  };
}

function tableFor(result, state, m, basePath, sectionState) {
  const quickFilters = QUICK_FILTERS.map((value) => ({value, label: m.quickFilters[value]}));
  const healthMap = Object.fromEntries(
    HEALTH_KEYS.map((key) => [key, {tone: HEALTH_TONE[key].badge, label: m.health[key].label}])
  );
  const filtered = isFiltered(state);
  if (!result) {
    return {state: sectionState, filtered, rows: [], quickFilters, healthMap, details: {}, note: ''};
  }
  const rows = result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    caption: m.table.caption(row.key, m.types[row.type], row.source),
    health: row.health,
    received: row.received,
    shown: row.shown,
    showRate: row.showRate,
    eng: row.eng,
    dismiss: row.dismiss,
    completed: row.completed,
    rank: row.rank,
    trend: row.trend
  }));
  const details = Object.fromEntries(
    Object.entries(result.details).map(([id, detail]) => [id, detailFor(detail, basePath, m)])
  );
  return {state: 'ready', filtered, rows, quickFilters, healthMap, details, note: m.table.note};
}

/**
 * The leaderboard-template `data` for one page state.
 * @param {object|null} result the service result, or null before the first load
 * @param {{range: string, source: string, type: string, audience: string, sources: string[], jtbd: string[], test: boolean, quick: string, widget: string}} state
 * @param {ReturnType<typeof import('./messages.js').messages>} m
 * @param {{basePath?: string, error?: boolean}} [options] (a section shows loading until the first result arrives)
 */
export function toLeaderboardData(result, state, m, {basePath = '', error = false} = {}) {
  const sectionState = result ? 'ready' : error ? 'error' : 'loading';
  const live = state.source === 'live';
  const range = rangeFromParam(state.range);
  const notice = live
    ? {type: 'warning', title: m.notices.live.title, message: m.notices.live.message(m.fmt.integer(LIVE_SCAN_LIMIT))}
    : {type: 'info', title: m.notices.sample.title, message: m.notices.sample.message};
  const table = tableFor(result, state, m, basePath, sectionState);
  const selectedId = result && hasOwn(result.details, state.widget) ? state.widget : null;
  return {
    page: {
      breadcrumbs: [
        {label: m.breadcrumbs.overview, href: `${basePath}/overview`},
        {label: m.breadcrumbs.insights},
        {label: m.breadcrumbs.leaderboard}
      ],
      heading: m.heading,
      lead: m.lead,
      caption: m.dataAsOf(m.fmt.dateTime(MOCK_NOW)),
      badge: {tone: 'info', label: m.preview}
    },
    source: {mode: live ? 'live' : 'sample', notice},
    filters: {
      range,
      presets: rangePresets(m.presets),
      selects: [
        {
          id: 'type',
          label: m.selects.type.label,
          value: state.type,
          options: TYPES.map((value) => ({value, label: m.selects.type[value]}))
        },
        {
          id: 'audience',
          label: m.selects.audience.label,
          value: state.audience,
          options: AUDIENCE_VALUES.map((value) => ({value, label: m.selects.audience[value]}))
        }
      ],
      sources: {
        value: state.sources,
        options: SOURCE_NAMES.map((value) => ({value, label: value, count: result ? (result.sourceCounts[value] ?? 0) : undefined}))
      },
      jtbd: {value: state.jtbd, options: JTBD_VALUES.map((value) => ({value, label: m.jtbd[value]}))},
      testTraffic: state.test
    },
    kpis: {
      state: sectionState,
      periodText: m.period(rangeDays(range)),
      items: result
        ? result.kpis.map((kpi) => ({
            label: m.kpi[kpi.key],
            value: kpi.value,
            format: kpi.format,
            delta: kpi.delta,
            sub: kpi.key === 'dismissRate' ? m.kpi.noComparison : ''
          }))
        : []
    },
    funnel: {
      state: sectionState,
      steps: result ? funnelSteps(result.funnel, m) : [],
      sideTiles: result
        ? result.funnel.sideTiles.map((tile) => ({label: m.funnel.sideTiles[tile.key], value: tile.value, format: 'integer'}))
        : []
    },
    changes: {
      state: sectionState,
      items: result ? result.changes.map((change) => ({id: change.id, title: change.title, meta: change.meta, date: change.date})) : []
    },
    table,
    initial: {
      selectedId,
      quickFilter: state.quick
    }
  };
}

