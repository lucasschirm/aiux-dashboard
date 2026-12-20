import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {loadAnalytics} from './analytics-service.js';

const LAST_28 = {start: '2026-11-21', end: '2026-12-18'};
const LAST_7 = {start: '2026-12-12', end: '2026-12-18'};
const LAST_14 = {start: '2026-12-05', end: '2026-12-18'};
const LAST_56 = {start: '2026-10-24', end: '2026-12-18'};

describe('loadAnalytics', () => {
  it('returns all three sections for any tab and is deterministic for equal inputs', async () => {
    const a = await loadAnalytics({tab: 'overview', range: LAST_28, users: 'all'});
    const b = await loadAnalytics({tab: 'tools', range: LAST_28, users: 'all'});
    assert.deepEqual(a, b);
    assert.ok(a.overview && a.agents && a.tools);
    assert.equal(a.days, 28);
    assert.equal(a.empty, false);
  });

  it('reports the board figures for the 28-day, all-users period', async () => {
    const result = await loadAnalytics({range: LAST_28, users: 'all'});
    assert.equal(result.overview.questions.asked, 749);
    assert.equal(result.overview.topics.overview, 1022);
    assert.equal(result.agents.distinct, 1822);
    assert.equal(result.tools.executions, 5192);
  });

  it('sources add up to the questions asked at the board period', async () => {
    const {overview} = await loadAnalytics({range: LAST_28, users: 'all'});
    const total = overview.sources.reduce((sum, source) => sum + source.questions, 0);
    assert.equal(total, overview.questions.asked);
  });

  it('scales volumes with the number of days', async () => {
    const short = await loadAnalytics({range: LAST_7, users: 'all'});
    const long = await loadAnalytics({range: LAST_56, users: 'all'});
    assert.equal(short.days, 7);
    assert.equal(long.days, 56);
    assert.equal(short.overview.questions.asked, Math.round(749 * 7 / 28));
    assert.equal(long.overview.questions.asked, 749 * 2);
    // Medians and rates do not scale with volume.
    assert.equal(long.tools.rows[0].avg, 1800);
    assert.equal(short.tools.rows[0].avg, 1800);
  });

  it('gives a smaller cohort fewer conversations than all users', async () => {
    const all = await loadAnalytics({range: LAST_28, users: 'all'});
    const internal = await loadAnalytics({range: LAST_28, users: 'internal'});
    const external = await loadAnalytics({range: LAST_28, users: 'external'});
    assert.ok(internal.overview.questions.asked < all.overview.questions.asked);
    assert.ok(external.overview.questions.asked < all.overview.questions.asked);
    assert.equal(internal.cohort, 'internal');
  });

  it('returns an empty result for the unknown cohort in a period under 14 days', async () => {
    const result = await loadAnalytics({range: LAST_7, users: 'unknown'});
    assert.equal(result.empty, true);
    assert.equal(result.overview.questions.asked, 0);
    assert.equal(result.overview.topics.overview, 0);
    assert.deepEqual(result.agents.rows, []);
    assert.equal(result.agents.footer, null);
    assert.deepEqual(result.tools.rows, []);
    assert.equal(result.tools.executions, 0);
    assert.equal(result.overview.sources.length, 4);
    assert.ok(result.overview.sources.every((source) => source.questions === 0));
  });

  it('returns data for the unknown cohort once the period is 14 days or longer', async () => {
    const result = await loadAnalytics({range: LAST_14, users: 'unknown'});
    assert.equal(result.empty, false);
    assert.ok(result.overview.questions.asked > 0);
  });

  it('keeps shared executions within the total', async () => {
    for (const users of ['all', 'internal', 'external', 'unknown']) {
      const result = await loadAnalytics({range: LAST_28, users});
      assert.ok(result.tools.shared <= result.tools.executions, users);
    }
  });

  it('falls back to all users for an unknown cohort value', async () => {
    const result = await loadAnalytics({range: LAST_28, users: 'martians'});
    assert.equal(result.cohort, 'all');
    assert.equal(result.overview.questions.asked, 749);
  });

  it('defaults to the board period when the range has no days', async () => {
    const result = await loadAnalytics({range: {start: 'x', end: 'y'}, users: 'all'});
    assert.equal(result.days, 28);
  });
});
