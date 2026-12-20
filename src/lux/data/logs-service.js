// Mock service for the Logs page. Every call is async and awaits mockLatency()
// once, so a real backend can replace it without touching the page.
import {mockLatency} from './mock/latency.js';
import {LOG_LEVELS, LOG_ROWS, TELEMETRY_CACHE_MINUTES} from './logs-mock.js';
import {matchesText, paginate, sortRows} from './query.js';

const DEFAULT_PAGE_SIZE = 100;
const DEFAULT_SORT = Object.freeze({key: 'created', dir: 'desc'});
const SORT_KEYS = ['created', 'level', 'module', 'message'];
const TIMED_WINDOW = 1000;

// Telemetry comes from the rows that carry [ms=N]. The mean uses the most
// recent 1,000 timed rows; the slowest is the method with the highest mean.
function telemetrySummary() {
  const timed = LOG_ROWS.filter((row) => row.ms !== null);
  const recent = timed.slice(0, TIMED_WINDOW);
  const meanMs = recent.length
    ? Math.round(recent.reduce((sum, row) => sum + row.ms, 0) / recent.length)
    : null;
  const groups = new Map();
  for (const row of timed) {
    const name = `${row.module}.${row.method}`;
    const group = groups.get(name) ?? {name, sum: 0, count: 0};
    group.sum += row.ms;
    group.count += 1;
    groups.set(name, group);
  }
  let slowest = null;
  for (const group of groups.values()) {
    const meanOfGroup = Math.round(group.sum / group.count);
    if (!slowest || meanOfGroup > slowest.meanMs) slowest = {name: group.name, meanMs: meanOfGroup};
  }
  return Object.freeze({meanMs, slowest, cacheMinutes: TELEMETRY_CACHE_MINUTES});
}

const TELEMETRY = telemetrySummary();

function countLevels(rows) {
  const counts = Object.fromEntries(LOG_LEVELS.map((level) => [level, 0]));
  for (const row of rows) counts[row.level] += 1;
  return counts;
}

function validSort(sort) {
  const key = SORT_KEYS.includes(sort?.key) ? sort.key : DEFAULT_SORT.key;
  const dir = sort?.dir === 'asc' || sort?.dir === 'desc' ? sort.dir : DEFAULT_SORT.dir;
  return {key, dir};
}

/**
 * One page of log messages. The level filter and the search text narrow the
 * rows; `levelCounts` ignore the level but honour the search text, so each
 * level card shows how many messages the search would give at that level.
 * @param {{level?: string|null, q?: string, sort?: {key: string, dir: string}, page?: number, pageSize?: number}} [query]
 * @returns {Promise<{rows: object[], total: number, page: number, pageCount: number,
 *   levelCounts: Record<string, number>, telemetry: {meanMs: number|null,
 *   slowest: {name: string, meanMs: number}|null, cacheMinutes: number}}>}
 */
export async function queryLogs({
  level = null,
  q = '',
  sort = DEFAULT_SORT,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE
} = {}) {
  await mockLatency();
  const byText = LOG_ROWS.filter((row) => matchesText(row, ['message', 'module', 'method'], q));
  const matching = LOG_LEVELS.includes(level) ? byText.filter((row) => row.level === level) : byText;
  const applied = validSort(sort);
  const sorted = sortRows(matching, applied.key, applied.dir);
  const {rows, page: current, pageCount, total} = paginate(sorted, page, pageSize);
  return {
    rows,
    total,
    page: current,
    pageCount,
    levelCounts: countLevels(byText),
    telemetry: TELEMETRY
  };
}

export {DEFAULT_PAGE_SIZE, DEFAULT_SORT, SORT_KEYS};
