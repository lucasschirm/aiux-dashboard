// Feed mock dataset: the 30-user directory, the candidate cards each user is
// offered, and the scoring arithmetic that ranks them. Pure: no AIUX imports, so
// node:test loads it. Card vocabulary (types, priorities, sources) is data; the
// page's own words are in src/lux/pages/feed/messages.js.
import {createRandom} from './mock/random.js';
import {minutesBefore} from './mock/now.js';

export const USER_COUNT = 30;
// The directory user with no candidate cards: the Feed `Empty` state.
export const EMPTY_USER = 'onecx_user030';
const FEED_SIZE = 6;
// The intent sub-score used when the personalization service has no match (a previewed user).
const FALLBACK_INTENT = 5;

export const userValue = (number) => `onecx_user${String(number).padStart(3, '0')}`;

const USER_VALUES = Array.from({length: USER_COUNT}, (_, index) => userValue(index + 1));

export const userValues = () => [...USER_VALUES];

const nameOf = (value) => `OneCX User${value.slice(-3)}`;
const emailOf = (value) => `${value}@example.com`;

/** A stable 32-bit seed from a text (FNV-1a), so each user always gets the same feed. */
export function seedOf(text) {
  let hash = 2166136261;
  for (const ch of text) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Directory rows for the preview search. */
export function directory() {
  return USER_VALUES.map((value) => ({value, label: nameOf(value), description: emailOf(value)}));
}

// Minutes before MOCK_NOW that a user was last seen. The Empty user is the oldest, so it is never a recent user.
function minutesSinceSeen(value) {
  if (value === EMPTY_USER) return 60 * 24 * 60;
  return createRandom(seedOf(value)).int(30, 60 * 24 * 20);
}

/** The most recently seen users, newest first. `lastSeen` is an ISO date-time. */
export function recentUsers(count) {
  return USER_VALUES.map((value) => ({value, name: nameOf(value), email: emailOf(value), minutes: minutesSinceSeen(value)}))
    .sort((a, b) => a.minutes - b.minutes)
    .slice(0, count)
    .map(({value, name, email, minutes}) => ({value, name, email, lastSeen: minutesBefore(minutes)}));
}

// The signed-in user's six candidates. Due dates are ISO calendar dates ('' when there is none).
const OWN_FEED = [
  {key: 'case', title: 'Case CS9775757 is awaiting your information', type: 'Action', priority: 'P1', ref: 'CS9775757', isNew: true, description: 'Your support engineer asked for logs before they can continue.', source: 'Customer Service', due: '2026-12-19', importance: 10, intent: 5, time: 10, exposures: 0, boost: 0},
  {key: 'learning-credits', title: 'Learning credits about to expire', type: 'Action', priority: 'P2', ref: 'LCA0362188', isNew: false, description: 'Use 3 remaining credits before your plan renews.', source: 'ServiceNow University', due: '2026-12-22', importance: 8, intent: 5, time: 8, exposures: 0, boost: 8},
  {key: 'invoice', title: 'Invoice INV-20931 is overdue', type: 'Action', priority: 'P3', ref: 'INV-20931', isNew: false, description: 'Payment was due Dec 15. Avoid service interruption.', source: 'Billing', due: '2026-12-20', importance: 6, intent: 5, time: 8, exposures: 5, boost: 0},
  {key: 'instance-upgrade', title: 'Instance upgrade scheduled', type: 'Awareness', priority: 'P2', ref: 'INST-PROD-01', isNew: false, description: 'Your production instance upgrades on Jan 6 at 02:00 UTC.', source: 'Instance Ops', due: '2027-01-06', importance: 8, intent: 5, time: 4, exposures: 2, boost: 0},
  {key: 'course', title: 'Resume learning: Flow Designer basics', type: 'Action', priority: 'P3', ref: 'COURSE-2231', isNew: false, description: 'You are 60% through this course.', source: 'Now Learning', due: '', importance: 6, intent: 5, time: 2, exposures: 3, boost: 5},
  {key: 'knowledge', title: 'Knowledge 26 is here', type: 'Awareness', priority: 'P4', ref: 'CAMPAIGN-K26', isNew: true, description: 'Register for sessions and plan your agenda.', source: 'Marketing', due: '', importance: 4, intent: 5, time: 2, exposures: 8, boost: 10}
];

// Six more candidates. Other users are offered six of the twelve, chosen from their seed.
const EXTRA = [
  {key: 'security-patch', title: 'Security patch available for your instance', type: 'Action', priority: 'P2', ref: 'PATCH-1182', isNew: false, description: 'Review the patch notes before the maintenance window.', source: 'Instance Ops', due: '2026-12-28', importance: 8, intent: 5, time: 6, exposures: 1, boost: 0},
  {key: 'timesheet', title: 'Timesheet due this week', type: 'Action', priority: 'P3', ref: 'TS-W51', isNew: true, description: 'Submit your timesheet for the current week.', source: 'Time Tracking', due: '2026-12-21', importance: 6, intent: 5, time: 10, exposures: 0, boost: 0},
  {key: 'customer-service-course', title: 'New course: Customer Service fundamentals', type: 'Awareness', priority: 'P5', ref: 'COURSE-3307', isNew: false, description: 'Recommended for your role in support.', source: 'Now Learning', due: '', importance: 2, intent: 5, time: 2, exposures: 1, boost: 4},
  {key: 'expense', title: 'Expense report needs a receipt', type: 'Action', priority: 'P3', ref: 'EXP-7741', isNew: false, description: 'Attach the receipt for the taxi fare on Dec 3.', source: 'Finance', due: '2026-12-23', importance: 6, intent: 5, time: 8, exposures: 6, boost: 0},
  {key: 'holiday-schedule', title: 'Holiday schedule for the support desk', type: 'Awareness', priority: 'P4', ref: 'NEWS-HOL26', isNew: false, description: 'Coverage changes between Dec 24 and Jan 2.', source: 'Support Operations', due: '', importance: 4, intent: 5, time: 4, exposures: 4, boost: 0},
  {key: 'survey', title: 'Survey: how was your last case?', type: 'Action', priority: 'P4', ref: 'SURVEY-882', isNew: false, description: 'Two minutes of feedback helps us improve support.', source: 'Customer Experience', due: '2026-12-30', importance: 4, intent: 5, time: 2, exposures: 9, boost: 0}
];

const POOL = [...OWN_FEED, ...EXTRA];

/** Fatigue penalty from exposures without engagement: 0, 5, 10, 20 or 30. Mirrors score-card.js. */
export function fatiguePenalty(exposures) {
  if (!Number.isFinite(exposures) || exposures <= 2) return 0;
  if (exposures <= 4) return 5;
  if (exposures <= 6) return 10;
  if (exposures <= 9) return 20;
  return 30;
}

/**
 * Scores one card with the scoring guide's arithmetic (mirrors score-card.js):
 * core = importance x5 + intent x2 + time x3 (capped at 100); fatigue unless
 * importance or time is 8 or more; final = core - fatigue + boost, bounded 0-100.
 */
export function scoreCard({importance, intent, time, exposures, boost}) {
  const core = Math.min(100, importance * 5 + intent * 2 + time * 3);
  const exempt = importance >= 8 || time >= 8;
  const fatigue = exempt ? 0 : fatiguePenalty(exposures);
  const final = Math.min(100, Math.max(0, core - fatigue + boost));
  return {core, fatigue, final};
}

function buildCard(def, intent, exposures) {
  const {core, fatigue, final} = scoreCard({importance: def.importance, intent, time: def.time, exposures, boost: def.boost});
  return {
    id: def.key,
    title: def.title,
    type: def.type,
    priority: def.priority,
    ref: def.ref,
    isNew: def.isNew,
    description: def.description,
    source: def.source,
    due: def.due,
    scores: {importance: def.importance, intent, time: def.time, exposures, core, fatigue, boost: def.boost, final}
  };
}

// Highest final score first; ties keep the candidate order. Ranks are 1..n.
function rankCards(cards) {
  return cards
    .map((card, index) => ({card, index}))
    .sort((a, b) => b.card.scores.final - a.card.scores.final || a.index - b.index)
    .map(({card}, index) => ({...card, rank: index + 1}));
}

/**
 * The ranked cards for a directory user, or the signed-in user's own feed when
 * `user` is empty or not a directory value. A previewed user has no intent match,
 * so the intent sub-score is the fallback. The same user always gets the same cards.
 * @param {string|null} user
 */
export function feedFor(user) {
  if (user === EMPTY_USER) return [];
  if (!user || !USER_VALUES.includes(user)) {
    return rankCards(OWN_FEED.map((def) => buildCard(def, def.intent, def.exposures)));
  }
  const random = createRandom(seedOf(user));
  const order = POOL.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random.next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const cards = order.slice(0, FEED_SIZE).map((index) => buildCard(POOL[index], FALLBACK_INTENT, random.int(0, 12)));
  return rankCards(cards);
}

/** The scoring guide's simulator defaults: priorities with their importance, and the sliders. */
export function simulatorConfig() {
  return {
    priorities: [
      {value: 'P1', importance: 10},
      {value: 'P2', importance: 8},
      {value: 'P3', importance: 6},
      {value: 'P4', importance: 4},
      {value: 'P5', importance: 2}
    ],
    priority: 'P2',
    days: 3,
    exposures: 0,
    maxDays: 30,
    maxExposures: 14
  };
}
