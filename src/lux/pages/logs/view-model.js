// Maps the Logs service result and the URL state to the logs-template `data`.
// Pure: no AIUX or lit imports, so node:test covers it.
import {LOG_LEVELS} from '../../data/logs-mock.js';

export const PAGE_SIZE = 100;
export const DEFAULT_SORT = Object.freeze({key: 'created', dir: 'desc'});
const SORT_KEYS = ['created', 'level', 'module', 'message'];
const SORT_DIRS = ['asc', 'desc'];
// Mean durations at or above this many ms are drawn in the warning tone.
const SLOW_MS = 1000;

// Tones for the level cards' dots and the table's level badges.
const LEVEL_TONES = {
  Debug: {tone: '', badgeTone: 'neutral'},
  Information: {tone: 'info', badgeTone: 'info'},
  Warning: {tone: 'warning', badgeTone: 'warning'},
  Error: {tone: 'error', badgeTone: 'error'}
};

/**
 * Canonical `key:dir` for a `sort` URL value, or null when the value is not a
 * known key and direction. The URL schema uses it, so a hand-edited value reads
 * as the default and is never written back by the next push.
 * @param {unknown} text
 * @returns {string|null}
 */
export function normalizeSort(text) {
  if (typeof text !== 'string') return null;
  const parts = text.split(':');
  if (parts.length !== 2) return null;
  const [key, dir] = parts;
  if (!SORT_KEYS.includes(key) || !SORT_DIRS.includes(dir)) return null;
  return `${key}:${dir}`;
}

/**
 * Reads the `sort` URL value `key:dir`. Anything `normalizeSort` rejects gives
 * the default.
 * @param {unknown} text
 * @returns {{key: string, dir: string}}
 */
export function parseSort(text) {
  const canonical = normalizeSort(text);
  if (canonical === null) return {...DEFAULT_SORT};
  const [key, dir] = canonical.split(':');
  return {key, dir};
}

function levelItems(result, messages) {
  return LOG_LEVELS.map((value) => ({
    value,
    label: messages.levelLabels[value],
    tone: LEVEL_TONES[value].tone,
    badgeTone: LEVEL_TONES[value].badgeTone,
    count: result.levelCounts[value] ?? 0
  }));
}

function telemetryItems(telemetry, messages) {
  const slowest = telemetry?.slowest ?? null;
  return [
    {
      label: messages.telemetry.meanTime,
      value: telemetry?.meanMs ?? null,
      format: 'duration',
      sub: messages.telemetry.meanSub
    },
    {
      label: messages.telemetry.slowest,
      value: slowest?.meanMs ?? null,
      format: 'duration',
      valueTone: slowest && slowest.meanMs >= SLOW_MS ? 'warning' : '',
      sub: slowest?.name ?? ''
    }
  ];
}

function tableRows(rows) {
  return rows.map((row) => ({
    id: row.id,
    created: row.created,
    level: row.level,
    module: row.module,
    method: row.method,
    message: row.message
  }));
}

/**
 * Builds the logs-template `data` from a service result.
 *
 * `error` (a failed load, even when an earlier result is kept) shows the error
 * states. With no result yet the sections show their loading states. While a
 * reload runs the page keeps the previous result, so `loading` is not mapped:
 * the sections stay on their data.
 * A filter that leaves no rows gives the no-match empty text.
 *
 * @param {object|null} result The service result, or null before the first load
 * @param {{level: string|null, q: string, sort: string, page: number}} state URL state
 * @param {ReturnType<typeof import('./messages.js').messages>} messages
 * @param {{error?: boolean}} [status]
 */
export function toLogsData(result, state, messages, {error = false} = {}) {
  const level = state?.level ?? null;
  const query = typeof state?.q === 'string' ? state.q : '';
  const sort = parseSort(state?.sort);
  const filtered = level !== null || query.trim() !== '';
  const failed = Boolean(error);
  const sectionState = failed ? 'error' : result ? 'ready' : 'loading';
  const ready = sectionState === 'ready';
  const emptyBody = filtered ? messages.noMatchBody : messages.emptyBody;

  const table = ready
    ? {
        title: messages.tableTitle,
        total: result.total,
        rows: tableRows(result.rows),
        sort,
        page: result.page,
        pageCount: result.pageCount,
        pageSize: PAGE_SIZE,
        emptyHeading: messages.emptyHeading,
        emptyBody
      }
    : {
        state: sectionState,
        title: messages.tableTitle,
        total: 0,
        rows: [],
        sort,
        page: 1,
        pageCount: 1,
        pageSize: PAGE_SIZE,
        emptyHeading: messages.emptyHeading,
        emptyBody
      };

  return {
    header: {eyebrow: messages.eyebrow, title: messages.title, lead: messages.lead},
    level,
    query,
    levels: {
      state: sectionState,
      period: messages.period,
      items: ready ? levelItems(result, messages) : []
    },
    telemetry: {
      state: sectionState,
      cacheMinutes: ready ? result.telemetry.cacheMinutes : undefined,
      items: ready ? telemetryItems(result.telemetry, messages) : []
    },
    table
  };
}
