// Seeded mock dataset for the Leaderboard page: 64 widgets with their 28-day
// volumes, the widget audit changes and the engagement channels. Pure: no AIUX,
// window or Date.now(). The first 12 widgets copy the leaderboard fixture
// (src/lux/components/fixtures is excluded from the build, so the data layer
// cannot import it); the other 52 are drawn from the same vocabularies.
import {createRandom} from './mock/random.js';

export const SOURCES = Object.freeze([
  'Now Learning',
  'Customer Service',
  'Store',
  'Billing',
  'Instance Ops',
  'Account',
  'Marketing',
  'ITSM',
  'Survey',
  'Onboarding'
]);
export const WIDGET_TYPES = Object.freeze(['action', 'awareness']);
export const AUDIENCES = Object.freeze(['external', 'internal', 'all']);
export const JTBD = Object.freeze(['learn', 'support', 'admin']);
export const HEALTH_KEYS = Object.freeze(['healthy', 'under', 'ignored', 'rejected', 'hidden', 'dormant', 'low']);
/** Engagement channels in the order of the mock shares (the labels come from the page's messages). */
export const CHANNELS = Object.freeze(['ctaLink', 'ctaButton', 'assistant', 'tagLink', 'dismiss']);
export const CHANNEL_SHARES = Object.freeze([0.46, 0.28, 0.12, 0.06, 0.08]);
export const RANK_SHARES = Object.freeze([0.38, 0.24, 0.14, 0.09, 0.06, 0.04, 0.03, 0.02, 0]);

// Each source belongs to one job to be done, so the JTBD filter follows the source.
export const JTBD_BY_SOURCE = Object.freeze({
  'Now Learning': 'learn',
  'Customer Service': 'learn',
  Store: 'learn',
  Billing: 'admin',
  'Instance Ops': 'admin',
  Account: 'admin',
  Marketing: 'learn',
  ITSM: 'support',
  Survey: 'support',
  Onboarding: 'learn'
});

// Widgets that only show when the test traffic is included.
const TEST_EVERY = 13;
const TEST_OFFSET = 7;
// Chance weights for the health of the generated widgets.
const HEALTH_POOL = [
  'healthy', 'healthy', 'healthy', 'healthy', 'healthy',
  'under', 'under', 'under', 'under',
  'ignored', 'ignored', 'ignored',
  'rejected', 'rejected',
  'dormant', 'dormant',
  'hidden', 'hidden',
  'low', 'low'
];
// Per-health ranges of the 28-day rates (ratios). Hidden and low sample are special cases below.
const PROFILE = Object.freeze({
  healthy: {eng: [0.2, 0.33], dismiss: [0.01, 0.04], rank: [1, 2.5], slope: [0.01, 0.06]},
  under: {eng: [0.08, 0.14], dismiss: [0.04, 0.09], rank: [3, 4.5], slope: [-0.03, 0]},
  ignored: {eng: [0.01, 0.04], dismiss: [0.005, 0.02], rank: [4, 6], slope: [-0.04, 0]},
  rejected: {eng: [0.02, 0.06], dismiss: [0.14, 0.22], rank: [4, 5], slope: [-0.06, -0.03]},
  dormant: {eng: [0.04, 0.08], dismiss: [0.02, 0.05], rank: [5, 7], slope: [-0.07, -0.04]},
  low: {eng: [0.3, 0.4], dismiss: [0, 0.05], rank: [1, 1.5], slope: [0, 0.02]}
});

// name, key, type, source, health, received, shown, engagement %, dismissed %, completed, average rank, weekly slope
// (the leaderboard fixture's rows)
const FIXTURE_ROWS = [
  ['Learning credits about to expire', 'learning_credits', 'action', 'Now Learning', 'healthy', 6420, 5890, 31.2, 3.1, 1104, 1.8, 0.06],
  ['Resume learning', 'resume_learning', 'action', 'Now Learning', 'healthy', 5980, 5320, 27.4, 4.0, 812, 2.3, 0.03],
  ['Case awaiting your info', 'case_awaiting', 'action', 'Customer Service', 'healthy', 4110, 3960, 24.8, 2.2, 640, 1.4, 0.02],
  ['Upgrade available', 'upgrade_avail', 'awareness', 'Store', 'under', 5200, 4410, 9.6, 7.8, 210, 3.9, -0.02],
  ['Instance alert', 'instance_alert', 'action', 'Instance Ops', 'healthy', 2870, 2800, 22.1, 1.9, 380, 1.2, 0.01],
  ['Billing overdue', 'billing_overdue', 'action', 'Billing', 'under', 1940, 1610, 12.4, 5.5, 120, 3.1, -0.01],
  ['Account review due', 'account_review', 'awareness', 'Account', 'ignored', 3300, 3050, 2.1, 1.2, 18, 5.6, -0.03],
  ['Knowledge 26 campaign', 'campaign_k26', 'awareness', 'Marketing', 'rejected', 4800, 4520, 4.2, 18.6, 40, 4.4, -0.05],
  ['P1 incident update', 'incident_p1', 'action', 'ITSM', 'low', 22, 18, 38.9, 0, 6, 1.0, 0],
  ['Survey request', 'survey_req', 'awareness', 'Survey', 'dormant', 640, 410, 6.3, 3.9, 12, 6.2, -0.07],
  ['Renew subscription', 'renew_sub', 'action', 'Billing', 'hidden', 1120, 0, null, null, 0, null, 0],
  ['Welcome tour', 'welcome_tour', 'awareness', 'Onboarding', 'hidden', 4018, 0, null, null, 0, null, 0]
];

// The 52 generated widgets: name, type and source from the same vocabularies.
const EXTRA_ROWS = [
  ['Certification due soon', 'action', 'Now Learning'],
  ['Course recommendation', 'awareness', 'Now Learning'],
  ['Learning path update', 'awareness', 'Now Learning'],
  ['Credits balance low', 'action', 'Now Learning'],
  ['Case status update', 'action', 'Customer Service'],
  ['Chat with an agent', 'action', 'Customer Service'],
  ['Knowledge article match', 'awareness', 'Customer Service'],
  ['Feedback request', 'awareness', 'Customer Service'],
  ['Store credit offer', 'awareness', 'Store'],
  ['Store bundle promo', 'awareness', 'Store'],
  ['Renewal reminder', 'action', 'Billing'],
  ['Invoice ready', 'awareness', 'Billing'],
  ['Payment method expiring', 'action', 'Billing'],
  ['Instance upgrade window', 'action', 'Instance Ops'],
  ['Maintenance notice', 'awareness', 'Instance Ops'],
  ['Backup check', 'action', 'Instance Ops'],
  ['Account owner change', 'awareness', 'Account'],
  ['Contact details review', 'action', 'Account'],
  ['Campaign spring launch', 'awareness', 'Marketing'],
  ['Webinar invite', 'awareness', 'Marketing'],
  ['Incident follow-up', 'action', 'ITSM'],
  ['Major incident summary', 'action', 'ITSM'],
  ['Change approval needed', 'action', 'ITSM'],
  ['Pulse survey', 'awareness', 'Survey'],
  ['NPS follow-up', 'awareness', 'Survey'],
  ['Survey reminder', 'action', 'Survey'],
  ['Welcome checklist', 'awareness', 'Onboarding'],
  ['First login guide', 'action', 'Onboarding'],
  ['Admin training path', 'awareness', 'Onboarding'],
  ['Trial expiry notice', 'action', 'Account'],
  ['Partner catalogue spotlight', 'awareness', 'Store'],
  ['Learning streak', 'awareness', 'Now Learning'],
  ['Certificate issued', 'awareness', 'Now Learning'],
  ['Ticket reopened', 'action', 'Customer Service'],
  ['Escalation reminder', 'action', 'Customer Service'],
  ['Quarterly review booking', 'action', 'Account'],
  ['Usage report ready', 'awareness', 'Instance Ops'],
  ['Patch available', 'action', 'Instance Ops'],
  ['Dunning reminder', 'action', 'Billing'],
  ['Tax document ready', 'awareness', 'Billing'],
  ['Event registration', 'awareness', 'Marketing'],
  ['Newsletter signup', 'awareness', 'Marketing'],
  ['Service catalog tip', 'awareness', 'ITSM'],
  ['Problem record update', 'action', 'ITSM'],
  ['Feedback on resolution', 'action', 'Survey'],
  ['Onboarding milestone', 'awareness', 'Onboarding'],
  ['Setup reminder', 'action', 'Onboarding'],
  ['Benefits reminder', 'awareness', 'Store'],
  ['Course deadline', 'action', 'Now Learning'],
  ['Practice quiz', 'awareness', 'Now Learning'],
  ['Support hours notice', 'awareness', 'Customer Service'],
  ['Access request update', 'action', 'Account']
];

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const round = (value, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;

function fixtureWidget([name, key, type, source, health, received, shown, engagement, dismissed, completed, rank, slope], index, random) {
  return {
    id: key,
    name,
    type,
    source,
    health,
    received28: received,
    shown28: shown,
    eng: engagement === null ? null : round(engagement / 100),
    dismiss: dismissed === null ? null : round(dismissed / 100),
    completed28: completed,
    rank,
    slope,
    boostTier: String(random.int(1, 3)),
    audience: random.pick(['external', 'external', 'internal', 'all']),
    test: false,
    index
  };
}

function generatedWidget([name, type, source], index, random) {
  const health = random.pick(HEALTH_POOL);
  const profile = PROFILE[health] ?? null;
  const hidden = health === 'hidden';
  const low = health === 'low';
  let received28 = random.int(1500, 6200);
  if (health === 'dormant') received28 = random.int(300, 900);
  if (low) received28 = random.int(20, 60);
  if (hidden) received28 = random.int(900, 4200);
  let shown28 = 0;
  if (low) shown28 = random.int(10, 29);
  else if (!hidden) shown28 = Math.round(received28 * (0.6 + random.next() * 0.3));
  const range = (pair) => pair[0] + random.next() * (pair[1] - pair[0]);
  const eng = hidden ? null : round(range(profile.eng));
  const dismiss = hidden ? null : round(range(profile.dismiss));
  const rank = hidden ? null : round(range(profile.rank), 1);
  const slope = hidden ? 0 : round(range(profile.slope), 3);
  const completed28 = hidden ? 0 : Math.round(shown28 * eng * 0.5);
  return {
    id: slug(name),
    name,
    type,
    source,
    health,
    received28,
    shown28,
    eng,
    dismiss,
    completed28,
    rank,
    slope,
    boostTier: String(random.int(1, 3)),
    audience: random.pick(['external', 'external', 'internal', 'all']),
    test: false,
    index
  };
}

function buildWidgets() {
  const random = createRandom(2701);
  const base = FIXTURE_ROWS.map((row, index) => fixtureWidget(row, index, random));
  const generated = EXTRA_ROWS.map((row, index) => generatedWidget(row, base.length + index, random));
  return [...base, ...generated].map(({index, ...widget}) => ({
    ...widget,
    key: widget.id,
    jtbd: JTBD_BY_SOURCE[widget.source],
    test: index >= FIXTURE_ROWS.length && index % TEST_EVERY === TEST_OFFSET,
    position: index
  }));
}

/** The 64 widgets, in table order. Every id and key is unique. */
export const WIDGETS = Object.freeze(buildWidgets());

/** Widget audit changes: the widget key, the change text and the age in days at the end of the window. */
export const CHANGES = Object.freeze([
  {id: 'c1', key: 'upgrade_avail', meta: 'Title changed; boost tier 1 → 2', daysBeforeEnd: 11},
  {id: 'c2', key: 'campaign_k26', meta: 'Eligibility widened to all external users', daysBeforeEnd: 17},
  {id: 'c3', key: 'survey_req', meta: 'Deactivated, then re-activated', daysBeforeEnd: 22},
  {id: 'c4', key: 'welcome_tour', meta: 'Created', daysBeforeEnd: 28}
]);

/** Rows the live source reports before its scan stops; the live notice shows it. */
export const LIVE_SCAN_LIMIT = 50001;

/** Ordered trend points for one widget (12 weeks), from its weekly slope. */
export function trendFor(slope, index) {
  return Array.from({length: 12}, (_, j) => Math.max(0.5, 10 * (1 + slope * j) + Math.sin(j * 1.7 + index) * 0.9)).map(
    (value) => Math.round(value * 10) / 10
  );
}
