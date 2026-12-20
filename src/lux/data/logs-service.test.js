import {afterEach, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {queryLogs} from './logs-service.js';
import {LOG_LEVEL_COUNTS, LOG_ROWS} from './logs-mock.js';
import {resetMockLatency} from './mock/latency.js';

afterEach(() => resetMockLatency());

describe('logs dataset', () => {
  it('has 1,642 rows whose level counts match the fixture proportions', () => {
    assert.equal(LOG_ROWS.length, 1642);
    const counted = {Debug: 0, Information: 0, Warning: 0, Error: 0};
    for (const row of LOG_ROWS) counted[row.level] += 1;
    assert.deepEqual(counted, LOG_LEVEL_COUNTS);
    assert.equal(Object.values(LOG_LEVEL_COUNTS).reduce((a, b) => a + b, 0), 1642);
  });

  it('is newest first, with timestamps counted back from MOCK_NOW', () => {
    assert.equal(LOG_ROWS[0].created.startsWith('2026-12-18 06:41'), true);
    for (let i = 1; i < LOG_ROWS.length; i += 1) {
      assert.ok(LOG_ROWS[i - 1].created >= LOG_ROWS[i].created, `row ${i} is out of order`);
    }
  });
});

describe('queryLogs', () => {
  it('returns the first page of 100 with the full total and 17 pages by default', async () => {
    const result = await queryLogs({});
    assert.equal(result.rows.length, 100);
    assert.equal(result.total, 1642);
    assert.equal(result.page, 1);
    assert.equal(result.pageCount, 17);
  });

  it('filters by level: the total equals that level count', async () => {
    const errors = await queryLogs({level: 'Error', pageSize: 100});
    assert.equal(errors.total, errors.levelCounts.Error);
    assert.equal(errors.total, 12);
    assert.ok(errors.rows.every((row) => row.level === 'Error'));
  });

  it('keeps the level counts for every level whatever level is selected', async () => {
    const all = await queryLogs({});
    const warning = await queryLogs({level: 'Warning'});
    assert.deepEqual(warning.levelCounts, all.levelCounts);
    assert.deepEqual(all.levelCounts, LOG_LEVEL_COUNTS);
  });

  it('clamps a page beyond the last page to the last page', async () => {
    const result = await queryLogs({page: 999});
    assert.equal(result.page, 17);
    assert.equal(result.rows.length, 42);
  });

  it('clamps a page below 1 and a non-finite page to page 1', async () => {
    assert.equal((await queryLogs({page: 0})).page, 1);
    assert.equal((await queryLogs({page: Number.NaN})).page, 1);
  });

  it('sorts by created ascending, oldest first', async () => {
    const asc = await queryLogs({sort: {key: 'created', dir: 'asc'}, pageSize: 1642});
    const times = asc.rows.map((row) => row.created);
    assert.deepEqual(times, [...times].sort());
    assert.equal(asc.rows[0].created, LOG_ROWS[LOG_ROWS.length - 1].created);
  });

  it('matches the search text in message, module or method, case-insensitively', async () => {
    const result = await queryLogs({q: 'TIMEOUT', pageSize: 1642});
    assert.ok(result.total > 0);
    assert.ok(
      result.rows.every((row) =>
        [row.message, row.module, row.method].some((text) => text.toLowerCase().includes('timeout'))
      )
    );
    assert.equal(result.total, result.levelCounts.Error);
  });

  it('keeps the level counts for the search text and ignores the level', async () => {
    const searched = await queryLogs({q: 'timeout'});
    const combined = await queryLogs({q: 'timeout', level: 'Debug'});
    assert.deepEqual(combined.levelCounts, searched.levelCounts);
    assert.equal(combined.total, 0);
    assert.equal(combined.pageCount, 1);
    assert.equal(combined.page, 1);
    assert.deepEqual(combined.rows, []);
  });

  it('returns no rows and one page for a search with no match', async () => {
    const result = await queryLogs({q: 'zzz-no-match'});
    assert.deepEqual(result.rows, []);
    assert.equal(result.total, 0);
    assert.equal(result.pageCount, 1);
    assert.equal(result.page, 1);
  });

  it('falls back to created descending for an unknown sort key or direction', async () => {
    const fallback = await queryLogs({sort: {key: 'nope', dir: 'up'}});
    const normal = await queryLogs({});
    assert.deepEqual(fallback.rows, normal.rows);
  });

  it('reports telemetry from the timed rows only', async () => {
    const {telemetry} = await queryLogs({});
    assert.equal(typeof telemetry.meanMs, 'number');
    assert.ok(Number.isFinite(telemetry.meanMs) && telemetry.meanMs > 0);
    assert.equal(telemetry.slowest.name, 'TmsClient.fetchTasksForUser');
    assert.equal(telemetry.slowest.meanMs, 5000);
    assert.equal(telemetry.cacheMinutes, 10);
  });
});
