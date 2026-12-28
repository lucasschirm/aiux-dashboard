// Pure navigation model for the aiux-nav-layout shell. No AIUX imports, so
// node:test can run it. application.js passes already-translated titles.

/**
 * @param {{overview: string, analytics: string, leaderboard: string, feed: string,
 *   records: string, incidents: string, manage: string, logs: string}} titles
 * Every item sets `hideToolbar`: each page's template renders its own header and h1, so the
 * nav layout's title toolbar would repeat the page title.
 * @returns {Array<object>} nav items in design order, with group dividers
 */
export function NAV_ITEMS(titles) {
  return [
    {icon: 'grid', title: titles.overview, action: {type: 'navigate', path: '/overview'}, hideToolbar: true},
    {divider: true},
    {icon: 'chart-line', title: titles.analytics, action: {type: 'navigate', path: '/analytics'}, hideToolbar: true},
    {icon: 'star', title: titles.leaderboard, action: {type: 'navigate', path: '/leaderboard'}, hideToolbar: true},
    {icon: 'ai-sparkle', title: titles.feed, action: {type: 'navigate', path: '/feed'}, hideToolbar: true},
    {divider: true},
    {icon: 'list', title: titles.records, action: {type: 'navigate', path: '/records'}, hideToolbar: true},
    {icon: 'list', title: titles.incidents, action: {type: 'navigate', path: '/incidents'}, hideToolbar: true},
    {divider: true},
    {icon: 'sliders', title: titles.manage, action: {type: 'navigate', path: '/admin'}, hideToolbar: true},
    {icon: 'document-blank', title: titles.logs, action: {type: 'navigate', path: '/logs'}, hideToolbar: true}
  ];
}

/**
 * True when `path` equals `prefix` or continues it at a segment boundary.
 * `/records` matches `/records` and `/records/c-1`, not `/recordsx`.
 */
function matchesSegment(pagePath, prefix) {
  return pagePath === prefix || pagePath.startsWith(`${prefix}/`);
}

/**
 * Returns a new array where only the item whose action path is the longest
 * segment-prefix of `pagePath` is marked active. Dividers are returned as-is.
 * No match (or a non-string `pagePath`) leaves every item inactive.
 */
export function withActive(items, pagePath) {
  let activeIndex = -1;
  let activeLength = -1;

  if (typeof pagePath === 'string') {
    items.forEach((item, index) => {
      const path = item.action?.path;
      if (item.divider || typeof path !== 'string') return;
      if (matchesSegment(pagePath, path) && path.length > activeLength) {
        activeIndex = index;
        activeLength = path.length;
      }
    });
  }

  return items.map((item, index) => {
    if (item.divider) return item;
    return {...item, active: index === activeIndex};
  });
}

// Old app paths and where they live now. /home was the scaffold's landing page.
const REDIRECTS = Object.freeze({'/home': '/overview'});

/**
 * The app path a navigation to `appPath` should go to instead, or undefined.
 * Used by application.js `navigate()` (client navigations) and the /home page
 * (a direct load).
 * @param {string|undefined} appPath
 * @returns {string|undefined}
 */
export function redirectFor(appPath) {
  if (typeof appPath !== 'string') return undefined;
  const path = appPath.length > 1 ? appPath.replace(/\/+$/, '') : appPath;
  return REDIRECTS[path];
}
