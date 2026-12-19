// Board data for the content organisms, copied from docs/design/canvas
// (Feed R5 cards and R7 scoring guide, RecordDetail session turns).
// Stories only; excluded from the build.
import {scoreCard} from '../organisms/scoring-guide/score-card.js';

// Feed R5: six ranked candidates. Scores come from the board's own signals
// (importance, intent, time, exposures, boost) through the same arithmetic as
// the scoring guide, so the card, the table and the guide agree.
const FEED_DEFS = [
  {title: 'Case CS9775757 is awaiting your information', type: 'Action', priority: 'P1', ref: 'CS9775757', isNew: true, description: 'Your support engineer asked for logs before they can continue.', source: 'Customer Service', due: 'Dec 19', importance: 10, intent: 5, time: 10, exposures: 0, boost: 0, href: '#case-CS9775757'},
  {title: 'Learning credits about to expire', type: 'Action', priority: 'P2', ref: 'LCA0362188', isNew: false, description: 'Use 3 remaining credits before your plan renews.', source: 'ServiceNow University', due: 'Dec 22', importance: 8, intent: 5, time: 8, exposures: 0, boost: 8, href: '#learning-LCA0362188'},
  {title: 'Invoice INV-20931 is overdue', type: 'Action', priority: 'P3', ref: 'INV-20931', isNew: false, description: 'Payment was due Dec 15. Avoid service interruption.', source: 'Billing', due: 'Dec 20', importance: 6, intent: 5, time: 8, exposures: 5, boost: 0, href: '#invoice-INV-20931'},
  {title: 'Instance upgrade scheduled', type: 'Awareness', priority: 'P2', ref: 'INST-PROD-01', isNew: false, description: 'Your production instance upgrades on Jan 6 at 02:00 UTC.', source: 'Instance Ops', due: 'Jan 6', importance: 8, intent: 5, time: 4, exposures: 2, boost: 0, href: '#instance-INST-PROD-01'},
  {title: 'Resume learning: Flow Designer basics', type: 'Action', priority: 'P3', ref: 'COURSE-2231', isNew: false, description: 'You are 60% through this course.', source: 'Now Learning', due: '', importance: 6, intent: 5, time: 2, exposures: 3, boost: 5, href: '#course-COURSE-2231'},
  {title: 'Knowledge 26 is here', type: 'Awareness', priority: 'P4', ref: 'CAMPAIGN-K26', isNew: true, description: 'Register for sessions and plan your agenda.', source: 'Marketing', due: '', importance: 4, intent: 5, time: 2, exposures: 8, boost: 10, href: '#campaign-K26'}
];

export const FEED_ITEMS = FEED_DEFS.map((def, index) => {
  const result = scoreCard(def);
  const {importance, intent, time, exposures, boost, href, ...text} = def;
  return {
    id: `feed-${index + 1}`,
    ...text,
    href,
    rank: 0,
    intentNote: 'Intent sub-score comes from your intent hierarchy (neutral match = 5).',
    scores: {importance, intent, time, exposures, core: result.core, fatigue: result.fatigue, boost, final: result.final}
  };
})
  .sort((a, b) => b.scores.final - a.scores.final)
  .map((item, index) => ({...item, rank: index + 1}));

// The first ranked card, as the Feed board opens it.
export const FEED_ITEM = FEED_ITEMS[0];

// RecordDetail "Turns" panel. Steps are shared by both turns; `turn` is the
// session turn index each step belongs to.
const TURN_STEPS = [
  {label: 'Check if current user is from support', status: 'success', ms: 210, turn: 0},
  {label: 'AI Agent', status: 'success', ms: 3400, turn: 0},
  {label: 'GSDR AI search tool', status: 'error', ms: 5000, turn: 0},
  {label: 'AI Agent', status: 'success', ms: 4100, turn: 0},
  {label: 'Show response to user', status: 'success', ms: 120, turn: 0},
  {label: 'Present resolution choice', status: 'success', ms: 95, turn: 0},
  {label: 'Wait for user widget interaction', status: 'success', ms: 38000, turn: 1},
  {label: 'AI Agent', status: 'success', ms: 2900, turn: 1},
  {label: 'CES survey', status: 'success', ms: 120, turn: 1},
  {label: 'Show response to user', status: 'success', ms: 110, turn: 1}
];

const stepsFor = (turn) => TURN_STEPS.map((step, index) => ({...step, index})).filter((step) => step.turn === turn).map(({label, status, ms}) => ({label, status, ms}));

export const TURNS = [
  {
    n: 1,
    input: 'vpn access issue',
    time: '6:40:12 AM',
    agent: 'Resolution Retriever',
    stepsText: '6 steps · 12.9 s',
    open: true,
    steps: stepsFor(0),
    output: 'Here are a few things to check for VPN access. Did this resolve your issue?',
    options: ['This resolved my issue', 'Create a case'],
    scores: [{label: 'No action · typed', tone: 'neutral'}]
  },
  {
    n: 2,
    input: 'reset the client and it connects now, thanks',
    time: '6:40:51 AM',
    agent: 'Resolution Retriever',
    stepsText: '4 steps · 41.1 s',
    open: false,
    steps: stepsFor(1),
    output: 'Thanks. How easy was it to get help today?',
    options: ['1–5 rating'],
    scores: [
      {label: 'Resolved', tone: 'success'},
      {label: 'CES 4/5', tone: 'info'}
    ]
  }
];

// Scoring guide R7: the five pipeline steps and the simulator defaults.
export const SCORING_STEPS = [
  {n: 1, title: '3 signals', description: 'Importance × 5, user intent × 2, time sensitivity × 3'},
  {n: 2, title: 'Core score', description: 'Sum of the weighted signals, 0–100'},
  {n: 3, title: 'Adjustments', description: 'Minus the fatigue penalty, plus the strategic boost'},
  {n: 4, title: 'Final score', description: 'Bounded 0–100'},
  {n: 5, title: 'Cards', description: 'All candidates, ranked by final score'}
];

export const SCORING_PRIORITIES = [
  {value: 'P1', label: 'P1 (importance 10)', importance: 10},
  {value: 'P2', label: 'P2 (importance 8)', importance: 8},
  {value: 'P3', label: 'P3 (importance 6)', importance: 6},
  {value: 'P4', label: 'P4 (importance 4)', importance: 4},
  {value: 'P5', label: 'P5 (importance 2)', importance: 2}
];

export const SCORING_SIMULATOR = {
  priorities: SCORING_PRIORITIES,
  priority: 'P2',
  days: 3,
  exposures: 0,
  maxDays: 30,
  maxExposures: 14
};
