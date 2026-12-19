// URL guard for hrefs that come from data. Lit does not sanitise attribute
// values, so a `javascript:` (or `data:`, `vbscript:`) URL in a page's data
// would run script when the link is activated.

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Returns the href when it is safe to render, otherwise ''. Relative paths,
 * query-only and fragment-only URLs are kept as written; absolute URLs must
 * use http, https, mailto or tel.
 * @param {unknown} href
 * @returns {string}
 */
export function safeHref(href) {
  if (typeof href !== 'string') return '';
  const value = href.trim();
  if (!value) return '';
  // Browsers ignore ASCII tab/newline inside a scheme ("java\tscript:").
  // eslint-disable-next-line no-control-regex -- stripping control characters is the point
  const compact = value.replace(/[\u0000-\u001F\u007F\s]+/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
  // Browsers treat a backslash as a slash, so \\host and /\host are
  // protocol-relative too.
  if (!scheme) return /^[/\\]{2}/.test(compact) ? '' : value;
  return SAFE_PROTOCOLS.has(`${scheme[1].toLowerCase()}:`) ? value : '';
}
