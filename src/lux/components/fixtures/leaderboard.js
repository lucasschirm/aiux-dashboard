// Leaderboard board data (docs/design/canvas/Leaderboard.dc.html) in the leaderboard-template `data` shape.
// Stories only; excluded from the build (aiux.json, .nowpackignore). Ratios are 0 to 1; the components format them.
import {trendPoints} from './tables.js';

// Health keys drive the table badge and the quick filters. `suggestion` is the widget-detail alert.
const HEALTH = {
  healthy: {tone: 'success', label: 'Healthy', suggestion: 'Keep as is; consider a higher boost tier.', suggestionTone: 'success'},
  under: {
    tone: 'warning',
    label: 'Under-performing',
    suggestion: 'Rewrite the title and call to action; engagement is below the portfolio median.',
    suggestionTone: 'warning'
  },
  ignored: {tone: 'neutral', label: 'Ignored', suggestion: 'Users see it but rarely act. Check intent targeting.', suggestionTone: 'info'},
  rejected: {tone: 'error', label: 'Rejected', suggestion: 'High dismiss rate. Narrow eligibility or pause the campaign.', suggestionTone: 'error'},
  hidden: {
    tone: 'neutral',
    label: 'Never shown',
    suggestion: 'Signals arrive but the card never ranks high enough to show. Review the boost tier.',
    suggestionTone: 'info'
  },
  dormant: {tone: 'neutral', label: 'Dormant', suggestion: 'Activity is falling. Confirm the source system still sends signals.', suggestionTone: 'info'},
  low: {tone: 'info', label: 'Low sample', suggestion: 'Fewer than 30 impressions. Wait for more data before acting.', suggestionTone: 'info'}
};

// name, key, type, source, health, received, shown, engagement %, dismissed %, completed, average rank, weekly slope
const RAW = [
  ['Learning credits about to expire', 'learning_credits', 'Action', 'Now Learning', 'healthy', 6420, 5890, 31.2, 3.1, 1104, 1.8, 0.06],
  ['Resume learning', 'resume_learning', 'Action', 'Now Learning', 'healthy', 5980, 5320, 27.4, 4.0, 812, 2.3, 0.03],
  ['Case awaiting your info', 'case_awaiting', 'Action', 'Customer Service', 'healthy', 4110, 3960, 24.8, 2.2, 640, 1.4, 0.02],
  ['Upgrade available', 'upgrade_avail', 'Awareness', 'Store', 'under', 5200, 4410, 9.6, 7.8, 210, 3.9, -0.02],
  ['Instance alert', 'instance_alert', 'Action', 'Instance Ops', 'healthy', 2870, 2800, 22.1, 1.9, 380, 1.2, 0.01],
  ['Billing overdue', 'billing_overdue', 'Action', 'Billing', 'under', 1940, 1610, 12.4, 5.5, 120, 3.1, -0.01],
  ['Account review due', 'account_review', 'Awareness', 'Account', 'ignored', 3300, 3050, 2.1, 1.2, 18, 5.6, -0.03],
  ['Knowledge 26 campaign', 'campaign_k26', 'Awareness', 'Marketing', 'rejected', 4800, 4520, 4.2, 18.6, 40, 4.4, -0.05],
  ['P1 incident update', 'incident_p1', 'Action', 'ITSM', 'low', 22, 18, 38.9, 0, 6, 1.0, 0],
  ['Survey request', 'survey_req', 'Awareness', 'Survey', 'dormant', 640, 410, 6.3, 3.9, 12, 6.2, -0.07],
  ['Renew subscription', 'renew_sub', 'Action', 'Billing', 'hidden', 1120, 0, null, null, 0, null, 0],
  ['Welcome tour', 'welcome_tour', 'Awareness', 'Onboarding', 'hidden', 4018, 0, null, null, 0, null, 0]
];

const RANK_SHARES = [0.38, 0.24, 0.14, 0.09, 0.06, 0.04, 0.03, 0.02, 0];
const ENGAGEMENT_SHARES = [
  ['CTA link', 0.46],
  ['CTA button', 0.28],
  ['Assistant handoff', 0.12],
  ['Tag link', 0.06],
  ['Dismiss', 0.08]
];

function detailFor([name, key, type, source, health, received, shown, engagement, dismissed, completed, rank]) {
  const meta = HEALTH[health];
  const never = shown === 0;
  const engaged = Math.round((shown * (engagement ?? 0)) / 100);
  const dismissedCount = Math.round((shown * (dismissed ?? 0)) / 100);
  return {
    name,
    key,
    type,
    source,
    boostTier: '2',
    health: {tone: meta.tone, label: meta.label},
    active: true,
    suggestion: {tone: meta.suggestionTone, text: meta.suggestion},
    lifecycle: never
      ? [
          {label: 'Received', value: received},
          {label: 'Shown', value: 0},
          {label: 'Completed', value: 0}
        ]
      : [
          {label: 'Received', value: received},
          {label: 'Shown', value: shown},
          {label: 'Engaged', value: engaged},
          {label: 'Completed', value: completed},
          {label: 'Dismissed', value: dismissedCount}
        ],
    rankAvgText: rank === null ? '—' : rank.toFixed(1),
    rankBins: never ? [] : RANK_SHARES.map((value, index) => ({label: index < 8 ? String(index + 1) : '9+', value})),
    engagement: never ? [] : ENGAGEMENT_SHARES.map(([label, value]) => ({label, value})),
    editHref: 'admin'
  };
}

const ROWS = RAW.map((row, index) => {
  const [name, key, type, source, health, received, shown, engagement, dismissed, completed, rank, slope] = row;
  return {
    id: key,
    name,
    caption: `${key} · ${type} · ${source}`,
    health,
    received,
    shown,
    showRate: received ? shown / received : null,
    eng: engagement === null ? null : engagement / 100,
    dismiss: dismissed === null ? null : dismissed / 100,
    completed,
    rank,
    trend: trendPoints(slope, index)
  };
});

const DETAILS = Object.fromEntries(RAW.map((row) => [row[1], detailFor(row)]));

const QUICK_FILTERS = [
  {value: 'all', label: 'All widgets'},
  {value: 'healthy', label: 'Top performers'},
  {value: 'under', label: 'Under-performing'},
  {value: 'ignored', label: 'Ignored'},
  {value: 'rejected', label: 'Most dismissed'},
  {value: 'dormant', label: 'Dormant'},
  {value: 'hidden', label: 'Never shown'},
  {value: 'low', label: 'Low sample'}
];

const HEALTH_MAP = Object.fromEntries(Object.entries(HEALTH).map(([key, meta]) => [key, {tone: meta.tone, label: meta.label}]));

const KPIS = [
  {label: 'Signals received', value: 40420, format: 'integer', delta: {value: 0.031, format: 'percent', direction: 'up', sentiment: 'good'}},
  {label: 'Users reached', value: 27904, format: 'integer', delta: {value: 0.04, format: 'percent', direction: 'up', sentiment: 'good'}},
  {label: 'Impressions', value: 46880, format: 'integer', delta: {value: 0.039, format: 'percent', direction: 'up', sentiment: 'good'}},
  {label: 'Engagement rate', value: 0.182, format: 'percent', delta: {value: 0.8, format: 'points', direction: 'up', sentiment: 'good'}},
  {label: 'Completions', value: 3342, format: 'integer', delta: {value: 0.053, format: 'percent', direction: 'up', sentiment: 'good'}},
  {label: 'Dismiss rate', value: 0.066, format: 'percent', sub: 'No comparison'}
];

const FUNNEL = [
  {label: 'Received', value: 40420, stepText: '100%'},
  {label: 'Shown', value: 31988, stepText: '79% of received'},
  {label: 'Engaged', value: 5806, stepText: '18% of shown'},
  {label: 'Completed after engaging', value: 3342, stepText: '58% of engaged'}
];

const SIDE_TILES = [
  {label: 'Completed on their own', value: 2140, format: 'integer'},
  {label: 'Dismissed', value: 2127, format: 'integer'},
  {label: 'Expired', value: 1904, format: 'integer'},
  {label: 'Never shown', value: 8432, format: 'integer'},
  {label: 'Still open', value: 22475, format: 'integer'}
];

const CHANGES = [
  {id: 'c1', title: 'Upgrade available', meta: 'Title changed; boost tier 1 → 2', date: '2026-12-01'},
  {id: 'c2', title: 'Knowledge 26 campaign', meta: 'Eligibility widened to all external users', date: '2026-11-27'},
  {id: 'c3', title: 'Survey request', meta: 'Deactivated, then re-activated', date: '2026-11-20'},
  {id: 'c4', title: 'Welcome tour', meta: 'Created', date: '2026-11-14'}
];

const SOURCES = ['Now Learning', 'Customer Service', 'Store', 'Billing', 'Instance Ops', 'Account', 'Marketing', 'ITSM', 'Survey', 'Onboarding'];

const BASE_FILTERS = {
  range: {start: '2026-11-02', end: '2026-12-02', dynamicTimeRange: '28d'},
  presets: [],
  selects: [
    {
      id: 'type',
      label: 'Widget type',
      value: 'all',
      options: [
        {value: 'all', label: 'All types'},
        {value: 'action', label: 'Action'},
        {value: 'awareness', label: 'Awareness'}
      ]
    },
    {
      id: 'audience',
      label: 'Audience',
      value: 'external',
      options: [
        {value: 'external', label: 'External (customers)'},
        {value: 'internal', label: 'Internal (employees)'},
        {value: 'all', label: 'All audiences'}
      ]
    }
  ],
  sources: {
    value: ['Now Learning', 'Customer Service'],
    options: SOURCES.map((label) => ({value: label, label, count: ROWS.filter((row) => row.caption.includes(label)).length}))
  },
  jtbd: {
    value: ['learn'],
    options: [
      {value: 'learn', label: 'Learn'},
      {value: 'support', label: 'Support'},
      {value: 'admin', label: 'Administer'}
    ]
  },
  testTraffic: false
};

const section = (state, extra = {}) => ({state, ...extra});

// The board's comparison period (the KPI deltas compare with the previous 30 days).
const PERIOD_TEXT = 'vs previous 30 days';

export const LEADERBOARD = {
  page: {
    breadcrumbs: [{label: 'Overview', href: 'overview'}, {label: 'Insights'}, {label: 'Leaderboard'}],
    heading: 'Widget leaderboard',
    lead: 'Which cards users see, act on and finish, per widget, over the selected period.',
    caption: 'Data as of Dec 2, 2026, 2:14 AM',
    badge: {tone: 'info', label: 'Preview'}
  },
  source: {
    mode: 'sample',
    notice: {type: 'info', title: 'Sample data', message: "You're viewing sample data. Values are illustrative until the analytics source is connected."}
  },
  filters: BASE_FILTERS,
  kpis: section('ready', {items: KPIS, periodText: PERIOD_TEXT}),
  funnel: section('ready', {steps: FUNNEL, sideTiles: SIDE_TILES}),
  changes: section('ready', {items: CHANGES}),
  table: section('ready', {
    rows: ROWS,
    filtered: false,
    quickFilters: QUICK_FILTERS,
    healthMap: HEALTH_MAP,
    details: DETAILS,
    note: 'Outcome metrics use signals received in the period; signals inside the 14-day attribution window are still maturing. Groups smaller than 5 users show “< 5”.'
  }),
  initial: {selectedId: null}
};

const withStates = (state, overrides = {}) => ({
  ...LEADERBOARD,
  kpis: {...LEADERBOARD.kpis, state},
  funnel: {...LEADERBOARD.funnel, state},
  changes: {...LEADERBOARD.changes, state},
  table: {...LEADERBOARD.table, state},
  ...overrides
});

export const LEADERBOARD_LOADING = withStates('loading');

export const LEADERBOARD_EMPTY = {
  ...withStates('empty'),
  kpis: section('empty', {items: [], periodText: PERIOD_TEXT}),
  funnel: section('empty', {steps: [], sideTiles: []}),
  changes: section('empty', {items: []}),
  table: {...LEADERBOARD.table, rows: [], state: 'ready'}
};

// Only the funnel errors; the KPIs, changes and table render.
export const LEADERBOARD_ERROR = {...LEADERBOARD, funnel: section('error', {steps: [], sideTiles: []})};

// Long names, captions and suggestions at the narrowest width.
export const LEADERBOARD_LONG = (() => {
  const longName = 'Learning credits about to expire for every enrolled professional certification programme across all regions';
  const rows = ROWS.map((row, index) => (index === 0 ? {...row, name: longName, caption: `${row.id} · Action · Enterprise learning management system with partner catalogues`} : row));
  const details = {...DETAILS, learning_credits: {...DETAILS.learning_credits, name: longName, source: 'Enterprise learning management system with partner catalogues and external credentials', suggestion: {tone: 'warning', text: 'Rewrite the title and call to action so the card explains the deadline in the first line, then review eligibility for every programme.'}}};
  return {
    ...LEADERBOARD,
    page: {...LEADERBOARD.page, heading: 'Widget leaderboard for every region, business unit and enrolled programme in the enterprise portfolio'},
    table: {...LEADERBOARD.table, rows, details}
  };
})();

export const LEADERBOARD_LIVE = {
  ...LEADERBOARD,
  source: {
    mode: 'live',
    notice: {type: 'warning', title: 'Partial', message: 'Scan limit reached (50,001 rows). Live mode shows shown and engaged signals only; click, dismiss and completion splits need event logging.'}
  }
};

export const LEADERBOARD_SELECTED = {...LEADERBOARD, initial: {selectedId: 'learning_credits'}};

export const LEADERBOARD_EMPTY_TABLE = {...LEADERBOARD, table: {...LEADERBOARD.table, rows: []}};

// No rows because a filter is set (a source, JTBD, quick filter or range off its default): the table offers Clear filters.
export const LEADERBOARD_EMPTY_FILTERED = {...LEADERBOARD, table: {...LEADERBOARD.table, rows: [], filtered: true}};
