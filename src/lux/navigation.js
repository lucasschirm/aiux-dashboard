// Pure navigation model for the aiux-nav-layout shell. No AIUX imports, so
// node:test can run it. application.js passes already-translated titles.

/**
 * @param {{overview: string, analytics: string, leaderboard: string, feed: string,
 *   records: string, manage: string, logs: string}} titles
 * @returns {Array<object>} nav items in design order, with group dividers
 */
export function NAV_ITEMS(titles) {
  return [
    {icon: 'grid', title: titles.overview, action: {type: 'navigate', path: '/overview'}},
    {divider: true},
    {icon: 'chart-line', title: titles.analytics, action: {type: 'navigate', path: '/analytics'}},
    {icon: 'star', title: titles.leaderboard, action: {type: 'navigate', path: '/leaderboard'}},
    {icon: 'ai-sparkle', title: titles.feed, action: {type: 'navigate', path: '/feed'}},
    {divider: true},
    {icon: 'list', title: titles.records, action: {type: 'navigate', path: '/records'}},
    {divider: true},
    {icon: 'sliders', title: titles.manage, action: {type: 'navigate', path: '/admin'}},
    {icon: 'document-blank', title: titles.logs, action: {type: 'navigate', path: '/logs'}}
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
