// Feed board data (docs/design/canvas/Feed.dc.html) in the feed-template `data` shape.
// Stories only; excluded from the build (aiux.json, .nowpackignore). Ranked items and the
// scoring guide come from content.js, which computes the same scores as the board.
import {FEED_ITEMS as BOARD_ITEMS, SCORING_STEPS, SCORING_SIMULATOR} from './content.js';

// content.js holds the board's due labels ("Dec 19"). The card takes ISO dates and formats them itself,
// so the fixture passes the calendar day the board shows.
const ISO_DUE = {'Dec 19': '2026-12-19', 'Dec 20': '2026-12-20', 'Dec 22': '2026-12-22', 'Jan 6': '2027-01-06'};
const FEED_ITEMS = BOARD_ITEMS.map((item) => ({...item, due: ISO_DUE[item.due] ?? item.due}));

const DIRECTORY = [
  {value: 'onecx_user018', label: 'OneCX User018', description: 'onecx_user018@example.com'},
  {value: 'onecx_user019', label: 'OneCX User019', description: 'onecx_user019@example.com'},
  {value: 'onecx_user001', label: 'OneCX User001', description: 'onecx_user001@example.com'},
  {value: 'onecx_user008', label: 'OneCX User008', description: 'onecx_user008@example.com'},
  {value: 'onecx_user003', label: 'OneCX User003', description: 'onecx_user003@example.com'},
  {value: 'onecx_user014', label: 'OneCX User014', description: 'onecx_user014@example.com'}
];

const RECENT_USERS = [
  {value: 'onecx_user018', name: 'OneCX User018', email: 'onecx_user018@example.com', lastSeen: 'Dec 18, 6:40 AM', actionLabel: 'View feed'},
  {value: 'onecx_user019', name: 'OneCX User019', email: 'onecx_user019@example.com', lastSeen: 'Dec 17, 6:18 PM', actionLabel: 'View feed'},
  {value: 'onecx_user001', name: 'OneCX User001', email: 'onecx_user001@example.com', lastSeen: 'Dec 17, 6:10 PM', actionLabel: 'View feed'},
  {value: 'onecx_user008', name: 'OneCX User008', email: 'onecx_user008@example.com', lastSeen: 'Dec 17, 12:54 PM', actionLabel: 'View feed'},
  {value: 'onecx_user003', name: 'OneCX User003', email: 'onecx_user003@example.com', lastSeen: 'Dec 15, 7:26 AM', actionLabel: 'View feed'},
  {value: 'onecx_user014', name: 'OneCX User014', email: 'onecx_user014@example.com', lastSeen: 'Dec 14, 5:37 PM', actionLabel: 'View feed'}
];

const RANKING_TAGS = [
  {label: 'Importance ×5', tone: 'primary'},
  {label: 'Intent ×2', tone: 'info'},
  {label: 'Time sensitivity ×3', tone: 'warning'},
  {label: 'Fatigue penalty', tone: 'error'},
  {label: 'Strategic boost', tone: 'success'}
];

export const FEED = {
  page: {
    eyebrow: 'Workspace',
    heading: 'Feed',
    lead: 'Personalized tasks and updates, ranked around what matters most.'
  },
  // The previewed user's value from `directory`; null shows the signed-in user's own feed.
  preview: {user: null},
  directory: DIRECTORY,
  recentUsers: {state: 'ready', items: RECENT_USERS},
  intent: {
    available: true,
    activeLabel: '✓ Intent API',
    activeTip: 'Intent matching is active',
    unavailableLabel: '× Intent API',
    unavailableTip: 'Personalization service unavailable',
    notice: {
      title: 'Intent matching is off',
      message: 'The personalization service is unavailable right now. Cards are still ranked, without intent matching.'
    }
  },
  feed: {state: 'ready', items: FEED_ITEMS},
  ranking: {
    summary: 'These signals explain the current feed. Open any card to see its own score breakdown. Activity classification: light day.',
    tags: RANKING_TAGS
  },
  guide: {steps: SCORING_STEPS, simulator: SCORING_SIMULATOR},
  initial: {view: 'cards', guideOpen: false}
};

const previewing = {...FEED, preview: {user: 'onecx_user018'}, intent: {...FEED.intent, available: false}};

export const FEED_PREVIEWING = previewing;

// A preview name that matches no user: the signed-in user's own feed with the notice above it.
export const FEED_UNKNOWN_PREVIEW = {
  ...FEED,
  previewNotice: {title: 'User not found', message: 'No user matches onecx_user404. Showing your own feed.'}
};

export const FEED_TABLE = {...FEED, initial: {view: 'table', guideOpen: false}};

export const FEED_GUIDE = {...FEED, initial: {view: 'cards', guideOpen: true}};

export const FEED_LOADING = {
  ...FEED,
  recentUsers: {...FEED.recentUsers, state: 'loading'},
  feed: {state: 'loading', items: []}
};

export const FEED_EMPTY = {
  ...FEED,
  recentUsers: {state: 'empty', items: []},
  feed: {state: 'ready', items: []}
};

// The feed errors; the recent users and the preview controls still render.
export const FEED_ERROR = {...FEED, feed: {state: 'error', items: []}};

// Long titles, descriptions and a long preview name at the narrowest width.
export const FEED_LONG = (() => {
  const items = FEED_ITEMS.map((item, index) =>
    index === 0
      ? {
          ...item,
          title: 'Case CS9775757 is awaiting your information from the enterprise support team before the work can continue',
          description: 'Your support engineer asked for diagnostic logs, a screenshot of the failing step and the exact time the problem started before they can continue the investigation.',
          source: 'Customer Service and Enterprise Support Operations',
          ref: 'CS9775757-ENTERPRISE-SUPPORT-OPERATIONS-LONG-REFERENCE'
        }
      : item
  );
  const directory = DIRECTORY.map((user, index) => (index === 0 ? {...user, label: 'OneCX User018 with a very long display name for the enterprise directory', description: 'onecx_user018.with.a.very.long.address@example.com'} : user));
  return {...FEED, directory, feed: {state: 'ready', items}};
})();
