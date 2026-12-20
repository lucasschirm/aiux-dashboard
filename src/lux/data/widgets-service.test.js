import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {loadLeaderboard} from './widgets-service.js';
import {WIDGETS, HEALTH_KEYS, SOURCES} from './widgets-mock.js';

const LAST_28 = {start: '2026-11-21', end: '2026-12-18', dynamicTimeRange: 'last-28'};
const LAST_7 = {start: '2026-12-12', end: '2026-12-18', dynamicTimeRange: 'last-7'};
const DEFAULT_FILTERS = {
  type: 'all',
  audience: 'external',
  sources: ['Now Learning', 'Customer Service'],
  jtbd: ['learn'],
  test: false
};
const ALL_FILTERS = {type: 'all', audience: 'all', sources: [], jtbd: [], test: true};
const kpi = (result, key) => result.kpis.find((item) => item.key === key);

describe('the widget set', () => {
  it('has 64 widgets with unique ids, each with a known health and type', () => {
    assert.equal(WIDGETS.length, 64);
    assert.equal(new Set(WIDGETS.map((widget) => widget.id)).size, 64);
    assert.ok(WIDGETS.every((widget) => HEALTH_KEYS.includes(widget.health)));
    assert.ok(WIDGETS.every((widget) => ['action', 'awareness'].includes(widget.type)));
  });

  it('includes the fixture widgets by key', () => {
    const ids = WIDGETS.map((widget) => widget.id);
    for (const key of ['learning_credits', 'upgrade_avail', 'renew_sub', 'welcome_tour']) {
      assert.ok(ids.includes(key), key);
    }
  });
});

describe('loadLeaderboard', () => {
  it('is deterministic for equal inputs', async () => {
    const a = await loadLeaderboard({range: LAST_28, source: 'sample', filters: DEFAULT_FILTERS});
    const b = await loadLeaderboard({range: LAST_28, source: 'sample', filters: DEFAULT_FILTERS});
    assert.deepEqual(a, b);
  });

  it('has a detail for every row id, and only for the rows', async () => {
    const result = await loadLeaderboard({range: LAST_28, filters: ALL_FILTERS});
    assert.equal(result.rows.length, 64);
    for (const row of result.rows) {
      assert.ok(Object.hasOwn(result.details, row.id), `missing detail for ${row.id}`);
      assert.equal(result.details[row.id].key, row.id);
    }
    assert.equal(Object.keys(result.details).length, result.rows.length);
  });

  it('applies the default filters to the rows of the two sources and the learn job', async () => {
    const result = await loadLeaderboard({range: LAST_28, filters: DEFAULT_FILTERS});
    assert.ok(result.rows.length > 0);
    assert.ok(result.rows.every((row) => ['Now Learning', 'Customer Service'].includes(row.source)));
    assert.ok(result.rows.some((row) => row.health === 'under'), 'the default view has an under-performing widget');
    assert.ok(result.rows.some((row) => row.id === 'learning_path_update' && row.health === 'under'));
  });

  it('keeps test widgets out unless the test traffic is included', async () => {
    const without = await loadLeaderboard({range: LAST_28, filters: {...ALL_FILTERS, test: false}});
    const withTest = await loadLeaderboard({range: LAST_28, filters: ALL_FILTERS});
    assert.ok(without.rows.length < withTest.rows.length);
    assert.equal(without.rows.length, 64 - WIDGETS.filter((widget) => widget.test).length);
  });

  it('scales the volumes with the number of days', async () => {
    const long = await loadLeaderboard({range: LAST_28, filters: ALL_FILTERS});
    const short = await loadLeaderboard({range: LAST_7, filters: ALL_FILTERS});
    // Seven of the 28 days: about a quarter of the volume.
    const ratio = kpi(short, 'signals').value / kpi(long, 'signals').value;
    assert.ok(ratio > 0.2 && ratio < 0.3, `ratio ${ratio}`);
    // Rates do not scale with the period.
    assert.ok(Math.abs(kpi(short, 'dismissRate').value - kpi(long, 'dismissRate').value) < 0.001);
  });

  it('answers the live source with different numbers, a null dismiss rate and no dismissed tile', async () => {
    const sample = await loadLeaderboard({range: LAST_28, filters: DEFAULT_FILTERS});
    const live = await loadLeaderboard({range: LAST_28, source: 'live', filters: DEFAULT_FILTERS});
    assert.notEqual(kpi(live, 'impressions').value, kpi(sample, 'impressions').value);
    assert.equal(kpi(live, 'dismissRate').value, null);
    assert.equal(live.funnel.sideTiles.find((tile) => tile.key === 'dismissed').value, null);
    assert.ok(live.rows.every((row) => row.dismiss === null));
  });

  it('returns empty rows and null rates for a filter combination with no widgets', async () => {
    const result = await loadLeaderboard({range: LAST_28, filters: {sources: ['Store'], jtbd: ['admin']}});
    assert.deepEqual(result.rows, []);
    assert.deepEqual(result.details, {});
    assert.equal(kpi(result, 'signals').value, 0);
    assert.equal(kpi(result, 'engagement').value, null);
    assert.equal(kpi(result, 'dismissRate').value, null);
  });

  it('gives each rate KPI a delta against the previous period', async () => {
    const result = await loadLeaderboard({range: LAST_28, filters: DEFAULT_FILTERS});
    assert.equal(kpi(result, 'signals').delta.format, 'percent');
    assert.equal(kpi(result, 'engagement').delta.format, 'points');
    assert.equal(kpi(result, 'dismissRate').delta, null);
  });

  it('counts each source over the widgets the other filters keep', async () => {
    const result = await loadLeaderboard({range: LAST_28, filters: {...ALL_FILTERS, test: false}});
    assert.deepEqual(Object.keys(result.sourceCounts).sort(), [...SOURCES].sort());
    assert.equal(
      Object.values(result.sourceCounts).reduce((sum, count) => sum + count, 0),
      result.rows.length
    );
    const narrowed = await loadLeaderboard({range: LAST_28, filters: {...ALL_FILTERS, test: false, sources: ['Store']}});
    assert.equal(narrowed.sourceCounts.Billing, result.sourceCounts.Billing, 'a source filter does not change the other counts');
  });

  it('lists only the changes inside the window, dated from the end of the range', async () => {
    const long = await loadLeaderboard({range: LAST_28, filters: DEFAULT_FILTERS});
    assert.equal(long.changes.length, 3);
    assert.equal(long.changes[0].date, '2026-12-07');
    const short = await loadLeaderboard({range: LAST_7, filters: DEFAULT_FILTERS});
    assert.equal(short.changes.length, 0);
  });

  it('gives a never-shown widget no rank bins or channels', async () => {
    const result = await loadLeaderboard({range: LAST_28, filters: ALL_FILTERS});
    const hidden = result.rows.find((row) => row.health === 'hidden');
    assert.ok(hidden, 'the data has a never-shown widget');
    assert.equal(result.details[hidden.id].rankBins.length, 0);
    assert.equal(result.details[hidden.id].engagement.length, 0);
  });

  it('keeps the funnel steps in order, each no larger than the step before', async () => {
    const {funnel} = await loadLeaderboard({range: LAST_28, filters: DEFAULT_FILTERS});
    assert.deepEqual(
      funnel.steps.map((step) => step.key),
      ['received', 'shown', 'engaged', 'completed']
    );
    for (let i = 1; i < funnel.steps.length; i += 1) {
      assert.ok(funnel.steps[i].value <= funnel.steps[i - 1].value);
    }
  });
});
