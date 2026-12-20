import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {toOverviewData} from './view-model.js';
import {loadOverview} from '../../data/overview-service.js';
import {rangeFromParam} from '../../data/range.js';

// Stub messages: every key is a function that returns its path and arguments, so
// tests can check which message a value came from. Nested keys are proxies too.
const stub = (path = 'm') =>
  new Proxy(() => path, {
    apply: (_target, _this, args) => `${path}(${args.map(String).join(',')})`,
    get: (_target, key) => (typeof key === 'symbol' ? undefined : stub(`${path}.${String(key)}`))
  });
const messages = stub();

const BASE = '/aiux/dashboard-boilerplate';
const scenario = async (state = {range: 'last-28', users: 'all'}) => {
  const range = rangeFromParam(state.range);
  const result = await loadOverview({range, users: state.users ?? 'all', compare: state.compare !== false});
  return toOverviewData(result, state, messages, {basePath: BASE});
};

describe('toOverviewData KPIs', () => {
  it('maps four KPI tiles with values, formats and sparklines', async () => {
    const data = await scenario();
    assert.equal(data.kpis.items.length, 4);
    assert.equal(data.kpis.state, 'ready');
    for (const kpi of data.kpis.items) {
      assert.ok(kpi.value !== null && kpi.value !== undefined);
      assert.ok(kpi.trend.length > 0);
    }
    assert.deepEqual(data.kpis.items.map((kpi) => kpi.format), ['integer', 'integer', 'percent', 'duration']);
  });

  it('prefixes every KPI link with the base path, and links errors to the Error logs', async () => {
    const data = await scenario();
    for (const kpi of data.kpis.items) assert.ok(kpi.link.href.startsWith(`${BASE}/`), kpi.link.href);
    assert.equal(data.kpis.items[2].link.href, `${BASE}/logs?level=Error`);
    assert.equal(data.kpis.items[0].link.href, `${BASE}/records`);
  });

  it('adds a delta to each KPI only when compare is on', async () => {
    const on = await scenario({range: 'last-28', users: 'all', compare: true});
    const off = await scenario({range: 'last-28', users: 'all', compare: false});
    for (const kpi of on.kpis.items) assert.notEqual(kpi.delta, null);
    for (const kpi of off.kpis.items) assert.equal(kpi.delta, null);
    assert.equal(on.kpis.items[2].delta.format, 'points');
    assert.equal(on.kpis.items[2].delta.sentiment, on.kpis.items[2].delta.direction === 'down' ? 'good' : 'bad');
  });

  it('shows the active users under conversations', async () => {
    const data = await scenario();
    assert.equal(data.kpis.items[0].sub, messages.activeUsers(34));
  });
});

describe('toOverviewData header, filters and freshness', () => {
  it('includes a freshness caption and a status badge link to the logs', async () => {
    const data = await scenario();
    assert.equal(data.header.caption, messages.dataThrough('2026-12-18T06:27:22Z'));
    assert.equal(data.header.status.href, `${BASE}/logs`);
  });

  it('maps the range, presets and the cohort select from the URL state', async () => {
    const data = await scenario({range: 'last-7', users: 'internal'});
    assert.equal(data.filters.range.dynamicTimeRange, 'last-7');
    assert.equal(data.filters.range.start, '2026-12-12');
    assert.equal(data.filters.presets.length, 5);
    const [cohort] = data.filters.selects;
    assert.equal(cohort.id, 'cohort');
    assert.equal(cohort.value, 'internal');
    assert.equal(cohort.options.length, 4);
  });

  it('counts applied filters: range, users and compare off', async () => {
    assert.equal((await scenario()).filters.appliedCount, 0);
    assert.equal((await scenario({range: 'last-7', users: 'external'})).filters.appliedCount, 2);
    assert.equal((await scenario({range: 'last-28', users: 'all', compare: false})).filters.appliedCount, 1);
  });

  it('falls back to the defaults for an invalid URL', async () => {
    const invalid = await scenario({range: '2026-13-40..x', users: 'martians'});
    const fallback = await scenario({range: 'last-28', users: 'all'});
    assert.deepEqual(invalid.filters.range, fallback.filters.range);
    assert.equal(invalid.filters.selects[0].value, 'all');
    assert.equal(invalid.filters.appliedCount, 0);
  });
});

describe('toOverviewData sections', () => {
  it('adds a previous-period series to the trend only when compare is on', async () => {
    const on = await scenario({range: 'last-28', users: 'all', compare: true});
    const off = await scenario({range: 'last-28', users: 'all', compare: false});
    assert.equal(on.trend.series.length, 2);
    assert.equal(off.trend.series.length, 1);
    assert.equal(on.trend.legend.length, 3);
    assert.equal(off.trend.legend.length, 2);
  });

  it('maps the trend table rows newest first with a failure rate', async () => {
    const data = await scenario();
    assert.equal(data.trend.table.rows.length, 28);
    assert.ok(data.trend.table.rows[0].date > data.trend.table.rows[1].date);
    assert.ok(data.trend.table.rows[0].rate >= 0);
  });

  it('gives the attention list four items with a count badge, each with an action link', async () => {
    const data = await scenario();
    assert.equal(data.attention.items.length, 4);
    assert.equal(data.attention.badge.label, messages.attention.openCount(4));
    for (const item of data.attention.items) assert.ok(item.action.href.startsWith(BASE));
  });

  it('passes one affected user to the intent title, so the one-user message is chosen', async () => {
    const state = {range: 'last-28', users: 'all', compare: true};
    const result = await loadOverview({range: rangeFromParam('last-28'), users: 'all', compare: true});
    result.attention = [{id: 'intent', users: 1}];
    const data = toOverviewData(result, state, messages, {basePath: BASE});
    assert.equal(data.attention.items[0].title, 'm.attention.intentTitle(1)');
  });

  it('maps recent conversations to record links under the base path', async () => {
    const data = await scenario();
    assert.equal(data.recent.items.length, 5);
    for (const item of data.recent.items) {
      assert.ok(item.href.startsWith(`${BASE}/records/`));
    }
    assert.equal(data.recent.link.href, `${BASE}/records`);
  });

  it('shows the health score with its target and status', async () => {
    const data = await scenario();
    assert.ok(data.health.score >= 0);
    assert.equal(data.health.target, 80);
    assert.equal(data.health.subscores.length, 4);
    assert.ok(data.health.status.tone === 'success' || data.health.status.tone === 'warning');
  });

  it('gives the model cost total a delta that is bad when cost rises, only when compare is on', async () => {
    const on = await scenario({range: 'last-28', users: 'all', compare: true});
    const off = await scenario({range: 'last-28', users: 'all', compare: false});
    assert.equal(on.summaries.modelCost.total.delta.format, 'percent');
    assert.equal(on.summaries.modelCost.total.delta.sentiment, on.summaries.modelCost.total.delta.direction === 'up' ? 'bad' : 'good');
    assert.equal(off.summaries.modelCost.total.delta, null);
  });

  it('drops the help and health links: no #method or #score-method targets are left', async () => {
    const data = await scenario();
    for (const kpi of data.kpis.items) {
      assert.equal(kpi.help.href, undefined);
      assert.equal(kpi.help.linkLabel, undefined);
    }
    assert.equal(data.health.href, '');
    assert.equal(data.health.linkLabel, '');
  });

  it('marks the model note when a model has no price', async () => {
    const data = await scenario();
    assert.equal(data.summaries.modelCost.note.tone, 'warning');
    assert.equal(data.summaries.modelCost.segments.at(-1).valueText, messages.modelCost.money(null));
  });
});

describe('toOverviewData empty, loading and error', () => {
  it('shows the empty states when the result has no traffic', async () => {
    const data = await scenario({range: 'last-28', users: 'unknown'});
    assert.equal(data.trend.state, 'empty');
    assert.equal(data.health.state, 'empty');
    assert.equal(data.summaries.topAgents.state, 'empty');
    assert.equal(data.summaries.modelCost.state, 'empty');
    assert.equal(data.summaries.outcomes.state, 'empty');
    assert.equal(data.kpis.state, 'ready');
    assert.equal(data.kpis.items[0].value, null);
    assert.equal(data.kpis.items[0].link, null);
    assert.equal(data.kpis.items[0].sub, '');
    assert.equal(data.summaries.topAgents.link, null);
    assert.equal(data.recent.link, null);
    assert.equal(data.attention.badge, null);
    assert.deepEqual(data.attention.items, []);
    assert.deepEqual(data.recent.items, []);
  });

  it('shows loading in every section and four KPI placeholders when there is no result', () => {
    const data = toOverviewData(null, {range: 'last-28', users: 'all'}, messages, {basePath: BASE});
    assert.equal(data.kpis.state, 'loading');
    assert.equal(data.kpis.items.length, 4);
    assert.equal(data.trend.state, 'loading');
    assert.equal(data.health.state, 'loading');
    assert.equal(data.attention.state, 'loading');
    assert.equal(data.header.status, null);
  });

  it('shows error in every section when the load failed with no result', () => {
    const data = toOverviewData(null, {range: 'last-28', users: 'all'}, messages, {basePath: BASE, error: true});
    assert.equal(data.trend.state, 'error');
    assert.equal(data.kpis.state, 'error');
    assert.equal(data.summaries.outcomes.state, 'error');
    assert.equal(data.recent.state, 'error');
  });

  it('keeps the last data and reports a failed refresh in the header', async () => {
    const result = await loadOverview({range: rangeFromParam('last-28'), users: 'all', compare: true});
    const data = toOverviewData(result, {range: 'last-28', users: 'all'}, messages, {basePath: BASE, error: true});
    assert.equal(data.trend.state, 'ready');
    assert.equal(data.header.status.tone, 'error');
    assert.equal(data.header.status.label(), 'm.refreshFailed()');
  });
});

describe('toOverviewData delta signs', () => {
  const state = {range: 'last-28', users: 'all', compare: true};
  const modelCost = (result) => result.summaries.models.reduce((sum, model) => sum + (model.cost ?? 0), 0);
  // The real last-28 result, with one previous-period value replaced by the test.
  const withResult = async (edit) => {
    const result = await loadOverview({range: rangeFromParam('last-28'), users: 'all', compare: true});
    edit(result);
    return toOverviewData(result, state, messages, {basePath: BASE});
  };

  it('a falling model cost is signed negative, down, and good (cost down is good)', async () => {
    const data = await withResult((result) => {
      result.summaries.previousCost = modelCost(result) * 1.25;
    });
    const total = data.summaries.modelCost.total.delta;
    assert.ok(Math.abs(total.value - -0.2) < 1e-9, `expected -0.2, got ${total.value}`);
    assert.equal(total.direction, 'down');
    assert.equal(total.sentiment, 'good');
    assert.equal(total.format, 'percent');
  });

  it('a rising model cost is signed positive, up, and bad (cost up is bad)', async () => {
    const data = await withResult((result) => {
      result.summaries.previousCost = modelCost(result) * 0.8;
    });
    const total = data.summaries.modelCost.total.delta;
    assert.ok(total.value > 0);
    assert.equal(total.direction, 'up');
    assert.equal(total.sentiment, 'bad');
  });

  it('a falling KPI keeps a magnitude, and the arrow and sentiment carry the direction', async () => {
    const data = await withResult((result) => {
      result.kpis.conversations.previous = result.kpis.conversations.value * 1.5;
    });
    const delta = data.kpis.items[0].delta;
    assert.ok(delta.value > 0, `KPI delta is a magnitude, got ${delta.value}`);
    assert.equal(delta.direction, 'down');
    assert.equal(delta.sentiment, 'bad');
  });

  it('a falling health score is signed negative, down, and bad', async () => {
    const data = await withResult((result) => {
      result.health.previous = result.health.score + 5;
    });
    assert.equal(data.health.delta.value, -5);
    assert.equal(data.health.delta.direction, 'down');
    assert.equal(data.health.delta.sentiment, 'bad');
  });
});
