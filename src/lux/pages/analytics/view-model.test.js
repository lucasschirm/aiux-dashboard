import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {toAnalyticsData} from './view-model.js';
import {loadAnalytics} from '../../data/analytics-service.js';

// Stands in for messages(): messages.js imports the platform i18n, which needs a
// browser. Leaves are callable proxies that print their path; the formatters and
// the option maps are plain values so the view model can read them.
const FMT = {
  integer: (value) => String(value),
  percent: (value, digits = 0) => `${(value * 100).toFixed(digits)}%`,
  dateTime: (iso) => `date(${iso})`
};
const PLAIN = {
  presets: {'last-7': 'Last 7 days', 'last-14': 'Last 14 days', 'last-28': 'Last 28 days', 'last-60': 'Last 60 days', 'last-90': 'Last 90 days'},
  agents: {
    showOptions: {all: 'All agents', failed: 'With failed runs', unknown: 'With unknown statuses'},
    sortOptions: {runs: 'Sort: Runs', failed: 'Sort: Failed runs', median: 'Sort: Median duration'}
  }
};
function leaf(trail) {
  return new Proxy(function leafTarget() {}, {
    get(_, key) {
      if (key === Symbol.toPrimitive || key === 'toString') return () => trail.join('.');
      return leaf([...trail, String(key)]);
    },
    apply(_, __, args) {
      return `${trail.join('.')}(${args.join(',')})`;
    }
  });
}
// Section maps the view model reads as plain objects; everything else is a leaf.
const AGENTS = new Proxy(
  {},
  {
    get(_, key) {
      if (key === 'showOptions' || key === 'sortOptions') return PLAIN.agents[key];
      return leaf(['agents', String(key)]);
    }
  }
);
const m = new Proxy(
  {},
  {
    get(_, key) {
      if (key === 'fmt') return FMT;
      if (key === 'agents') return AGENTS;
      if (key in PLAIN) return PLAIN[key];
      return leaf([String(key)]);
    }
  }
);
const str = String;

const BASE = '/aiux/dashboard-boilerplate';
const STATE = {tab: 'overview', range: 'last-28', users: 'all'};

async function resultFor(range = {start: '2026-11-21', end: '2026-12-18'}, users = 'all') {
  return loadAnalytics({range, users});
}

describe('toAnalyticsData with a loaded result', () => {
  it('maps the URL tab to activeTab and shows the four engagement KPIs', async () => {
    const data = toAnalyticsData(await resultFor(), {...STATE, tab: 'agents'}, m, {basePath: BASE});
    assert.equal(data.activeTab, 'agents');
    assert.equal(data.overview.engagement.state, 'ready');
    assert.equal(data.overview.engagement.items.length, 4);
    assert.deepEqual(data.overview.engagement.items.map((item) => item.value), [39, 693, 1129, 39]);
    assert.equal(str(data.overview.engagement.items[1].sub), 'engagement.flowSub(Resolution Retriever,30)');
  });

  it('computes flow 1 rates over answered questions', async () => {
    const {overview} = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    const [asked, resolved, createCase, notResolved, noAction] = overview.flow1.tiles;
    assert.equal(asked.valueText, '749');
    assert.equal(resolved.valueText, '34%');
    assert.equal(resolved.valueTone, 'success');
    assert.equal(createCase.valueText, '4%');
    assert.equal(createCase.valueTone, 'warning');
    assert.equal(notResolved.valueText, '2%');
    assert.equal(noAction.valueText, '60%');
    assert.equal(str(noAction.sub), 'flow1.noActionSub(80)');
    assert.equal(resolved.help.heading.toString(), 'flow1.resolved');
  });

  it('marks the best resolved and top create-case sources and keeps the no-answer dashes', async () => {
    const {overview} = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    const rows = overview.sources.table.rows;
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map((row) => row.q), [302, 250, 181, 16]);
    assert.deepEqual(rows.map((row) => row.resTag), ['', 'best', '', '']);
    assert.deepEqual(rows.map((row) => row.ccTag), ['', 'top', '', '']);
    const none = rows[3];
    assert.equal(none.res, '—');
    assert.equal(none.nr, '—');
    assert.equal(none.cc, '56%*');
    assert.equal(overview.sources.segments.length, 4);
    assert.equal(overview.sources.segments[3].color, 'var(--color-border-default)');
  });

  it('builds the topic counts, eyebrows and outcome-level shares', async () => {
    const {overview} = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    assert.deepEqual(overview.flow2.topics.map((topic) => topic.count), [1022, 0, 26, 30, 35]);
    assert.equal(str(overview.flow2.topics[0].eyebrow), 'flow2.topicNumber(1)');
    const levels = overview.flow2.panels.overview.levels;
    assert.equal(levels.length, 3);
    assert.equal(levels[2].boxes[0].value, 37);
    assert.ok(Math.abs(levels[2].boxes[0].pct - 37 / 1022) < 1e-9);
    assert.equal(overview.flow2.panels.overview.kind, 'levels');
  });

  it('gives funnels their steps in order and a verification funnel without drop', async () => {
    const {overview} = toAnalyticsData(await resultFor(), {...STATE, tab: 'overview'}, m, {basePath: BASE});
    const solution = overview.flow2.panels.solution;
    assert.equal(solution.kind, 'funnels');
    assert.deepEqual(solution.funnels[0].steps.map((step) => step.value), [26, 21, 12, 11]);
    assert.deepEqual(solution.funnels[1].steps.map((step) => step.value), [26, 21, 5, 3]);
    const verify = overview.flow2.panels.link.funnels[1];
    assert.equal(verify.showDrop, false);
    assert.deepEqual(verify.steps.map((step) => step.value), [15, 13, 1, 1]);
  });

  it('builds the agents table with the cohort footer and the tab count', async () => {
    const data = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    assert.equal(data.agents.rows.length, 6);
    assert.equal(data.agents.rows[0].name, 'MyNow Hub CX Agent');
    assert.equal(data.agents.footer.conv, 1822);
    assert.equal(data.agents.footer.median, 6800);
    assert.equal(data.agents.toolbar.selects[0].options[1].label, 'With failed runs');
    assert.equal(data.tabs[1].count, 6);
  });

  it('colours tool error rates by the board rule and shows the executions notice', async () => {
    const data = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    assert.equal(data.tools.rows.length, 7);
    const gsdr = data.tools.rows[0];
    assert.equal(gsdr.rate, '7.4%');
    assert.deepEqual(data.tools.columns[3].badgeMap['7.4%'], {tone: 'error', label: '7.4%'});
    assert.equal(data.tools.columns[3].badgeMap['0.6%'].tone, 'neutral');
    assert.equal(data.tools.columns[3].badgeMap['1.5%'].tone, 'warning');
    assert.equal(data.tools.rows[2].err, '');
    assert.ok(str(data.tools.notice.title).includes('5192'));
    assert.equal(data.tabs[2].count, 7);
  });

  it('prefixes every app link with the base path', async () => {
    const data = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    assert.equal(data.header.breadcrumbs[0].href, `${BASE}/overview`);
    assert.equal(data.header.breadcrumbs[1].href, undefined);
    assert.equal(data.header.badges[0].href, `${BASE}/logs`);
    assert.equal(data.conversations.cta.href, `${BASE}/records`);
    assert.equal(data.quality.cta.href, `${BASE}/admin`);
  });

  it('reads the range and users from the state', async () => {
    const data = toAnalyticsData(await resultFor(), {tab: 'overview', range: 'last-7', users: 'internal'}, m, {basePath: BASE});
    assert.equal(data.filters.range.dynamicTimeRange, 'last-7');
    assert.equal(data.filters.range.start, '2026-12-12');
    assert.equal(data.filters.range.end, '2026-12-18');
    assert.equal(data.filters.selects[0].id, 'cohort');
    assert.equal(data.filters.selects[0].value, 'internal');
    assert.equal(data.filters.appliedCount, 1);
    assert.equal(data.filters.presets.length, 5);
    assert.equal(data.filters.presets[0].payload.end, '2026-12-18');
    assert.equal(str(data.filters.periodText), 'period(2026-12-12,2026-12-19)');
  });

  it('counts no applied filter for the all-users default', async () => {
    const data = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    assert.equal(data.filters.appliedCount, 0);
    assert.equal(data.filters.selects[0].options.length, 4);
  });

  it('keeps the previous data on a reload (the loading flag is not used once data exists)', async () => {
    const data = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE, loading: true});
    assert.equal(data.overview.engagement.state, 'ready');
    assert.equal(data.agents.rows.length, 6);
  });
});

describe('toAnalyticsData for an empty combination', () => {
  it('sets the overview, agents and tools to the empty state and keeps the topic empty view', async () => {
    const result = await resultFor({start: '2026-12-12', end: '2026-12-18'}, 'unknown');
    const data = toAnalyticsData(result, {tab: 'overview', range: 'last-7', users: 'unknown'}, m, {basePath: BASE});
    assert.equal(data.overview.engagement.state, 'empty');
    assert.equal(data.overview.flow1.state, 'empty');
    assert.equal(data.overview.sources.state, 'empty');
    assert.equal(data.overview.flow2.state, 'ready');
    assert.equal(data.agents.state, 'empty');
    assert.deepEqual(data.agents.rows, []);
    assert.equal(data.agents.footer, null);
    assert.equal(data.tools.state, 'empty');
    assert.equal(data.tools.notice, null);
    assert.deepEqual(data.tools.rows, []);
    assert.equal(data.tabs[1].count, 0);
  });

  it('gives every topic an empty panel with a reset action', async () => {
    const result = await resultFor({start: '2026-12-12', end: '2026-12-18'}, 'unknown');
    const {overview} = toAnalyticsData(result, STATE, m, {basePath: BASE});
    for (const id of ['overview', 'awaiting', 'solution', 'link', 'watch']) {
      const panel = overview.flow2.panels[id];
      assert.equal(panel.kind, 'empty', id);
      assert.equal(str(panel.empty.actionLabel), 'users.resetAction');
    }
    assert.ok(overview.flow2.topics.every((topic) => topic.count === 0));
  });

  it('shows the empty data as zeros in the sources table', async () => {
    const result = await resultFor({start: '2026-12-12', end: '2026-12-18'}, 'unknown');
    const {overview} = toAnalyticsData(result, STATE, m, {basePath: BASE});
    assert.deepEqual(overview.sources.table.rows.map((row) => row.q), [0, 0, 0, 0]);
    assert.equal(overview.flow1.tiles[1].valueText, '—');
  });
});

describe('toAnalyticsData before a result (first load, failure, degenerate)', () => {
  it('shows the loading state for every section with no rows', () => {
    const data = toAnalyticsData(null, STATE, m, {basePath: BASE});
    assert.equal(data.overview.engagement.state, 'loading');
    assert.equal(data.overview.flow1.state, 'loading');
    assert.equal(data.overview.sources.state, 'loading');
    assert.equal(data.overview.flow2.state, 'loading');
    assert.equal(data.agents.state, 'loading');
    assert.equal(data.tools.state, 'loading');
    assert.deepEqual(data.agents.rows, []);
    assert.deepEqual(data.tools.rows, []);
    assert.equal(data.tabs[1].count, undefined);
    assert.deepEqual(data.header.badges, []);
  });

  it('shows the error state for every section when the first load failed', () => {
    const data = toAnalyticsData(null, STATE, m, {basePath: BASE, error: true});
    assert.equal(data.overview.engagement.state, 'error');
    assert.equal(data.overview.sources.state, 'error');
    assert.equal(data.agents.state, 'error');
    assert.equal(data.tools.state, 'error');
    assert.equal(data.activeTab, 'overview');
  });

  it('keeps the placeholder tabs while there is no result', () => {
    const data = toAnalyticsData(null, {tab: 'quality', range: 'last-28', users: 'all'}, m, {basePath: BASE});
    assert.equal(data.activeTab, 'quality');
    assert.equal(data.quality.cta.href, `${BASE}/admin`);
  });

  it('falls back to the default range for an invalid range value', () => {
    const data = toAnalyticsData(null, {tab: 'overview', range: 'x', users: 'martians'}, m, {basePath: BASE});
    assert.equal(data.filters.range.dynamicTimeRange, 'last-28');
    assert.equal(data.filters.selects[0].value, 'martians');
  });
});

describe('counts of one reach the messages raw, so the singular form is chosen', () => {
  it('passes a count of 1 for the notices, users, distinct conversations and executions', async () => {
    const base = await resultFor();
    const answered = base.overview.questions.answered;
    const result = {
      ...base,
      agents: {...base.agents, distinct: 1},
      tools: {...base.tools, executions: 1},
      overview: {...base.overview, notices: 1, flowUsers: 1}
    };
    const data = toAnalyticsData(result, STATE, m, {basePath: BASE});
    assert.equal(str(data.header.badges[0].label), 'dataQuality(1)');
    assert.equal(str(data.overview.engagement.items[1].sub), `engagement.flowSub(${base.overview.flowAgents.flow1},1)`);
    assert.equal(str(data.overview.engagement.items[2].sub), `engagement.flowSub(${base.overview.flowAgents.flow2},1)`);
    assert.equal(str(data.overview.flow1.tiles[0].sub), `flow1.askedSub(${answered},1)`);
    assert.equal(str(data.agents.description), 'agents.description(1)');
    assert.equal(str(data.tools.notice.title), 'tools.noticeTitle(1)');
  });

  it('passes a count of 2 or more the same way, so the plural form is chosen', async () => {
    const data = toAnalyticsData(await resultFor(), STATE, m, {basePath: BASE});
    assert.equal(str(data.header.badges[0].label), 'dataQuality(2)');
    assert.match(str(data.agents.description), /^agents\.description\(\d{2,}\)$/);
  });
});
