import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSort, parseSort, toLogsData} from './view-model.js';

// Stand-in messages: the view model only reads these keys.
const messages = {
  title: 'Logs',
  eyebrow: 'Admin',
  lead: 'Lead',
  period: 'today',
  levelLabels: {Debug: 'Debug', Information: 'Information', Warning: 'Warning', Error: 'Error'},
  telemetry: {meanTime: 'Mean time', meanSub: 'Last 1,000 timed logs', slowest: 'Slowest average'},
  tableTitle: "Today's messages",
  emptyHeading: 'No log messages',
  emptyBody: 'No messages have been logged today.',
  noMatchBody: 'No messages match your filter.'
};

const row = (id, level = 'Information') => ({
  id,
  created: '2026-12-18 06:41:22',
  level,
  module: 'FeedApi',
  method: 'getUserFeed',
  message: `message ${id}`,
  ms: 412
});

const result = (overrides = {}) => ({
  rows: [row('l1'), row('l2', 'Error')],
  total: 1642,
  page: 1,
  pageCount: 17,
  levelCounts: {Debug: 340, Information: 1204, Warning: 86, Error: 12},
  telemetry: {
    meanMs: 182,
    slowest: {name: 'TmsClient.fetchTasksForUser', meanMs: 1940},
    cacheMinutes: 10
  },
  ...overrides
});

const DEFAULT_STATE = {level: null, q: '', sort: 'created:desc', page: 1};

describe('normalizeSort', () => {
  it('returns the canonical key:dir for a valid value', () => {
    assert.equal(normalizeSort('message:asc'), 'message:asc');
    assert.equal(normalizeSort('created:desc'), 'created:desc');
  });

  it('returns null for an invalid or non-string value, so the URL default applies', () => {
    for (const text of ['nope:up', 'created:DESC', 'created', 'a:b:c', '', undefined, 3]) {
      assert.equal(normalizeSort(text), null, String(text));
    }
  });
});

describe('parseSort', () => {
  it('reads a known key and direction', () => {
    assert.deepEqual(parseSort('message:asc'), {key: 'message', dir: 'asc'});
    assert.deepEqual(parseSort('level:desc'), {key: 'level', dir: 'desc'});
    assert.deepEqual(parseSort('module:asc'), {key: 'module', dir: 'asc'});
  });

  it('gives the default for an unknown key, an unknown direction or a malformed value', () => {
    for (const text of ['nope:up', 'created:DESC', 'created', 'created:asc:x', '', 'a:b:c']) {
      assert.deepEqual(parseSort(text), {key: 'created', dir: 'desc'}, text);
    }
  });

  it('gives the default for a non-string value', () => {
    assert.deepEqual(parseSort(undefined), {key: 'created', dir: 'desc'});
    assert.deepEqual(parseSort(null), {key: 'created', dir: 'desc'});
    assert.deepEqual(parseSort(['created:asc']), {key: 'created', dir: 'desc'});
  });

  it('returns a fresh object, so a caller cannot change the default', () => {
    parseSort(undefined).key = 'changed';
    assert.deepEqual(parseSort(undefined), {key: 'created', dir: 'desc'});
  });
});

describe('toLogsData', () => {
  it('has the fixture shape: header, level, query, levels, telemetry and table', () => {
    const data = toLogsData(result(), DEFAULT_STATE, messages);
    assert.deepEqual(Object.keys(data), ['header', 'level', 'query', 'levels', 'telemetry', 'table']);
    assert.deepEqual(data.header, {eyebrow: 'Admin', title: 'Logs', lead: 'Lead'});
    assert.equal(data.level, null);
    assert.equal(data.query, '');
    assert.equal(data.levels.period, 'today');
    assert.equal(data.telemetry.cacheMinutes, 10);
  });

  it('maps the level cards from the result counts, with tones and badge tones', () => {
    const {levels} = toLogsData(result(), DEFAULT_STATE, messages);
    assert.equal(levels.state, 'ready');
    assert.deepEqual(
      levels.items.map((item) => [item.value, item.label, item.tone, item.badgeTone, item.count]),
      [
        ['Debug', 'Debug', '', 'neutral', 340],
        ['Information', 'Information', 'info', 'info', 1204],
        ['Warning', 'Warning', 'warning', 'warning', 86],
        ['Error', 'Error', 'error', 'error', 12]
      ]
    );
  });

  it('maps telemetry to raw durations, with the slow tone at 1 s and above', () => {
    const {telemetry} = toLogsData(result(), DEFAULT_STATE, messages);
    assert.deepEqual(telemetry.items, [
      {label: 'Mean time', value: 182, format: 'duration', sub: 'Last 1,000 timed logs'},
      {
        label: 'Slowest average',
        value: 1940,
        format: 'duration',
        valueTone: 'warning',
        sub: 'TmsClient.fetchTasksForUser'
      }
    ]);
    const fast = toLogsData(
      result({telemetry: {meanMs: 5, slowest: {name: 'A.b', meanMs: 999}, cacheMinutes: 10}}),
      DEFAULT_STATE,
      messages
    );
    assert.equal(fast.telemetry.items[1].valueTone, '');
  });

  it('takes the table total, pages and rows from the result, without the ms field', () => {
    const {table} = toLogsData(result(), DEFAULT_STATE, messages);
    assert.equal(table.total, 1642);
    assert.equal(table.pageCount, 17);
    assert.equal(table.page, 1);
    assert.equal(table.pageSize, 100);
    assert.equal(table.title, "Today's messages");
    assert.deepEqual(table.rows[0], {
      id: 'l1',
      created: '2026-12-18 06:41:22',
      level: 'Information',
      module: 'FeedApi',
      method: 'getUserFeed',
      message: 'message l1'
    });
    assert.deepEqual(table.sort, {key: 'created', dir: 'desc'});
  });

  it('echoes the level and query from the state and applies the parsed sort', () => {
    const data = toLogsData(result(), {level: 'Error', q: 'timeout', sort: 'message:asc', page: 2}, messages);
    assert.equal(data.level, 'Error');
    assert.equal(data.query, 'timeout');
    assert.deepEqual(data.table.sort, {key: 'message', dir: 'asc'});
  });

  it('gives the default sort for a hand-edited sort value', () => {
    const data = toLogsData(result(), {...DEFAULT_STATE, sort: 'nope:up'}, messages);
    assert.deepEqual(data.table.sort, {key: 'created', dir: 'desc'});
  });

  it('shows the no-match text when a level or a query leaves no rows', () => {
    const empty = result({rows: [], total: 0, pageCount: 1});
    const byLevel = toLogsData(empty, {...DEFAULT_STATE, level: 'Debug'}, messages);
    assert.equal(byLevel.table.emptyHeading, 'No log messages');
    assert.equal(byLevel.table.emptyBody, 'No messages match your filter.');
    const byQuery = toLogsData(empty, {...DEFAULT_STATE, q: 'zzz-no-match'}, messages);
    assert.equal(byQuery.table.emptyBody, 'No messages match your filter.');
    const whitespace = toLogsData(empty, {...DEFAULT_STATE, q: '   '}, messages);
    assert.equal(whitespace.table.emptyBody, 'No messages have been logged today.');
  });

  it('shows the day-empty text with no filter', () => {
    const empty = result({rows: [], total: 0, pageCount: 1});
    const data = toLogsData(empty, DEFAULT_STATE, messages);
    assert.equal(data.table.emptyBody, 'No messages have been logged today.');
    assert.deepEqual(data.table.rows, []);
    assert.equal(data.table.pageCount, 1);
  });

  it('shows the loading states before the first result', () => {
    const data = toLogsData(null, DEFAULT_STATE, messages, {loading: true});
    assert.equal(data.levels.state, 'loading');
    assert.deepEqual(data.levels.items, []);
    assert.equal(data.telemetry.state, 'loading');
    assert.deepEqual(data.telemetry.items, []);
    assert.equal(data.table.state, 'loading');
    assert.deepEqual(data.table.rows, []);
  });

  it('shows the error states, and the error wins over a kept result', () => {
    const failed = toLogsData(null, DEFAULT_STATE, messages, {error: true});
    assert.equal(failed.table.state, 'error');
    assert.equal(failed.levels.state, 'error');
    assert.equal(failed.telemetry.state, 'error');
    assert.deepEqual(failed.table.rows, []);

    const kept = toLogsData(result(), DEFAULT_STATE, messages, {error: true});
    assert.equal(kept.table.state, 'error');
    assert.deepEqual(kept.table.rows, []);
    assert.equal(kept.levels.items.length, 0);
  });

  it('keeps the previous data during a reload: loading does not replace a result', () => {
    const data = toLogsData(result(), DEFAULT_STATE, messages, {loading: true});
    assert.equal(data.table.state, undefined);
    assert.equal(data.table.total, 1642);
    assert.equal(data.levels.items.length, 4);
  });

  it('degenerate telemetry gives null values and empty subtitles', () => {
    const data = toLogsData(
      result({telemetry: {meanMs: null, slowest: null, cacheMinutes: 10}}),
      DEFAULT_STATE,
      messages
    );
    assert.equal(data.telemetry.items[0].value, null);
    assert.equal(data.telemetry.items[1].value, null);
    assert.equal(data.telemetry.items[1].sub, '');
    assert.equal(data.telemetry.items[1].valueTone, '');
  });
});
