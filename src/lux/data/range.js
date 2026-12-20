// Date-range URL parameter for the route pages. Pure.
//
// The range is a page-defined preset id (templates receive
// `filters.presets` = [{id, label, payload: {start, end}}] and report the
// chosen id as `range.dynamicTimeRange`), so the URL token is that id. The
// legacy spelling `<n>d` (e.g. `28d`, used by the leaderboard fixture) is
// normalised to `last-<n>`. A custom span is written as `YYYY-MM-DD..YYYY-MM-DD`.
import {MOCK_NOW} from './mock/now.js';

/** Preset ids: a window of the last n days ending on the mock "today". */
export const RANGE_TOKENS = Object.freeze(['last-7', 'last-14', 'last-28', 'last-60', 'last-90']);
export const DEFAULT_RANGE_TOKEN = 'last-28';

const DAY_MS = 86_400_000;
const MAX_SPAN_DAYS = 366;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDay(text) {
  const match = DAY_RE.exec(typeof text === 'string' ? text : '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  const valid =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? ms : null;
}

const formatDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Milliseconds at 00:00 UTC of the day of `now`. */
function dayOf(now) {
  const parsed = Date.parse(now);
  const base = new Date(Number.isNaN(parsed) ? Date.parse(MOCK_NOW) : parsed);
  return Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate());
}

/** Known token for a value (after normalising `<n>d`), or null. */
function tokenOf(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  const legacy = /^(\d+)d$/.exec(text);
  const token = legacy ? `last-${legacy[1]}` : text;
  return RANGE_TOKENS.includes(token) ? token : null;
}

const daysIn = (token) => Number(token.slice('last-'.length));

/** Whether start..end are real dates, in order, and no longer than the maximum span. */
function validSpan(start, end) {
  const s = parseDay(start);
  const e = parseDay(end);
  if (s === null || e === null || s > e) return false;
  return (e - s) / DAY_MS + 1 <= MAX_SPAN_DAYS;
}

function tokenRange(token, now) {
  const end = dayOf(now);
  const start = end - (daysIn(token) - 1) * DAY_MS;
  return {start: formatDay(start), end: formatDay(end), dynamicTimeRange: token};
}

/**
 * Reads a URL range parameter. A token gives its window ending on the day of
 * `now`; a valid `YYYY-MM-DD..YYYY-MM-DD` span gives that span with an empty
 * token; anything else gives the default token's window.
 * @param {string|undefined} param
 * @param {string} [now=MOCK_NOW]
 * @returns {{start: string, end: string, dynamicTimeRange: string}}
 */
export function rangeFromParam(param, now = MOCK_NOW) {
  const text = typeof param === 'string' ? param : '';
  const parts = text.split('..');
  if (parts.length === 2 && validSpan(parts[0], parts[1])) {
    return {start: parts[0], end: parts[1], dynamicTimeRange: ''};
  }
  return tokenRange(tokenOf(text) ?? DEFAULT_RANGE_TOKEN, now);
}

/**
 * Writes a range as its URL parameter: the token when `dynamicTimeRange` is a
 * known token (after normalising), else the span when both dates are valid,
 * else ''.
 * @param {{start?: string, end?: string, dynamicTimeRange?: string}} range
 * @returns {string}
 */
export function rangeToParam(range) {
  const token = tokenOf(range?.dynamicTimeRange);
  if (token) return token;
  if (validSpan(range?.start, range?.end)) return `${range.start}..${range.end}`;
  return '';
}

/**
 * The preset list for the date-range picker (`filters.presets`).
 * @param {Record<string, string>} labels localised label per token
 * @param {string} [now=MOCK_NOW]
 * @returns {{id: string, label: string, payload: {start: string, end: string}}[]}
 */
export function rangePresets(labels, now = MOCK_NOW) {
  return RANGE_TOKENS.map((id) => {
    const {start, end} = tokenRange(id, now);
    return {id, label: labels?.[id] ?? id, payload: {start, end}};
  });
}

/**
 * Inclusive number of days in a range, 0 when the range is not valid.
 * @param {{start?: string, end?: string}} range
 * @returns {number}
 */
export function rangeDays(range) {
  const s = parseDay(range?.start);
  const e = parseDay(range?.end);
  if (s === null || e === null || s > e) return 0;
  return (e - s) / DAY_MS + 1;
}
