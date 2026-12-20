import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {loadOverview} from './overview-service.js';
import {rangeFromParam} from './range.js';
import {getConversation} from './conversations-service.js';
import {MOCK_NOW} from './mock/now.js';
import {FIRST_CONVERSATION_ID} from './conversations-mock.js';

const query = (range = 'last-28', users = 'all', compare = true) => ({
  range: rangeFromParam(range),
  users,
  compare
});

describe('loadOverview', () => {
  it('returns the same result for equal inputs', async () => {
    const first = await loadOverview(query('last-28', 'internal'));
    const second = await loadOverview(query('last-28', 'internal'));
    assert.deepEqual(first, second);
  });

  it('returns every section of the overview shape', async () => {
    const result = await loadOverview(query());
    for (const key of ['range', 'users', 'compare', 'kpis', 'series', 'health', 'summaries', 'attention', 'recent', 'freshness']) {
      assert.ok(key in result, `missing ${key}`);
    }
    assert.equal(result.range.days, 28);
    assert.equal(result.range.dynamicTimeRange, 'last-28');
    assert.equal(result.series.dates.length, 28);
    assert.equal(result.kpis.conversations.value > 0, true);
  });

  it('scales with the range length', async () => {
    const week = await loadOverview(query('last-7'));
    const month = await loadOverview(query('last-28'));
    assert.ok(week.kpis.conversations.value < month.kpis.conversations.value);
    assert.equal(week.series.dates.length, 7);
  });

  it('splits the traffic by cohort: internal plus external is all', async () => {
    const all = await loadOverview(query('last-28', 'all'));
    const internal = await loadOverview(query('last-28', 'internal'));
    const external = await loadOverview(query('last-28', 'external'));
    assert.equal(all.kpis.conversations.value, internal.kpis.conversations.value + external.kpis.conversations.value);
    assert.equal(all.kpis.runs.value, internal.kpis.runs.value + external.kpis.runs.value);
  });

  it('returns no data for the unknown cohort, with empty lists and no attention items', async () => {
    const result = await loadOverview(query('last-28', 'unknown'));
    assert.equal(result.kpis.conversations.value, 0);
    assert.equal(result.kpis.failureRate.value, null);
    assert.equal(result.kpis.duration.value, null);
    assert.equal(result.health, null);
    assert.deepEqual(result.summaries.agents, []);
    assert.deepEqual(result.summaries.models, []);
    assert.deepEqual(result.attention, []);
    assert.deepEqual(result.recent, []);
  });

  it('falls back to all cohorts for an unknown users value', async () => {
    const result = await loadOverview(query('last-28', 'martians'));
    assert.equal(result.users, 'all');
    assert.deepEqual(result, await loadOverview(query('last-28', 'all')));
  });

  it('adds the previous period and deltas only when compare is on', async () => {
    const on = await loadOverview(query('last-28', 'all', true));
    const off = await loadOverview(query('last-28', 'all', false));
    assert.equal(off.compare, false);
    assert.equal(off.range.previous, null);
    assert.equal(off.series.previousRuns, null);
    assert.equal(off.kpis.conversations.previous, null);
    assert.equal(off.health.previous, null);
    assert.equal(on.compare, true);
    assert.equal(on.series.previousRuns.length, 28);
    assert.ok(on.kpis.conversations.previous > 0);
    assert.equal(on.kpis.conversations.value, off.kpis.conversations.value);
    assert.ok(on.summaries.previousCost > 0);
    assert.equal(off.summaries.previousCost, null);
  });

  it('describes the previous window directly before the current one', async () => {
    const result = await loadOverview(query('last-7'));
    assert.deepEqual(result.range.previous, {start: '2026-12-05', end: '2026-12-11'});
  });

  it('keeps the health score and sub-scores within 0 to 100', async () => {
    const result = await loadOverview(query());
    assert.ok(result.health.score >= 0 && result.health.score <= 100);
    for (const value of Object.values(result.health.subscores)) {
      assert.ok(value >= 0 && value <= 100);
    }
  });

  it('reports the snapshot freshness behind MOCK_NOW', async () => {
    const result = await loadOverview(query());
    assert.equal(result.freshness.lagMinutes, 14);
    assert.equal(result.freshness.asOf, '2026-12-18T06:27:22Z');
  });

  it('returns at most five recent conversations, newest first', async () => {
    const result = await loadOverview(query());
    assert.equal(result.recent.length, 5);
    const times = result.recent.map((item) => item.time);
    assert.deepEqual([...times].sort().reverse(), times);
  });

  it('every recent item id is a real conversation that getConversation resolves', async () => {
    for (const range of ['last-7', 'last-28', 'last-60']) {
      const result = await loadOverview(query(range));
      assert.equal(result.recent.length, 5, range);
      for (const item of result.recent) {
        const conversation = await getConversation(item.id);
        assert.ok(conversation, `${range}: ${item.id} does not resolve`);
        assert.equal(conversation.title, item.title);
        assert.ok(['open', 'resolved', 'failed'].includes(item.outcome));
      }
    }
  });

  it('the newest recent item is the dataset conversation with the latest activity', async () => {
    const result = await loadOverview(query('last-28'));
    assert.equal(result.recent[0].id, FIRST_CONVERSATION_ID);
  });

  it('the recent list holds only conversations inside the selected window', async () => {
    const week = await loadOverview(query('last-7'));
    assert.ok(week.recent.length > 0);
    const oldest = new Date(Date.parse(MOCK_NOW) - 6 * 86_400_000).toISOString().slice(0, 10);
    for (const item of week.recent) {
      assert.ok(item.time.slice(0, 10) >= oldest && item.time.slice(0, 10) <= '2026-12-18', item.time);
    }
  });

  it('a window older than the dataset gives an empty recent list', async () => {
    const result = await loadOverview({range: {start: '2026-10-01', end: '2026-10-05', dynamicTimeRange: ''}, users: 'all', compare: true});
    assert.ok(result.kpis.conversations.value > 0, 'the window still has overview traffic');
    assert.deepEqual(result.recent, []);
  });

  it('the recent list is empty for a cohort with no traffic (the cohort is otherwise ignored, as the conversations have no cohort field)', async () => {
    const result = await loadOverview(query('last-28', 'unknown'));
    assert.deepEqual(result.recent, []);
  });

  it('returns an empty result for a range that is not valid', async () => {
    const result = await loadOverview({range: {start: '', end: '', dynamicTimeRange: ''}, users: 'all', compare: true});
    assert.equal(result.kpis.conversations.value, 0);
    assert.equal(result.range.days, 0);
    assert.deepEqual(result.series.dates, []);
  });
});
