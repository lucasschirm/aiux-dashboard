import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {adminEditHref, toLeaderboardData} from './view-model.js';
import {decodeConditions} from '../../data/admin-query.js';
import {ALLOWED_FIELDS, ALLOWED_OPERATORS, queryEntity} from '../../data/admin-service.js';
import {loadLeaderboard} from '../../data/widgets-service.js';
import {LIVE_SCAN_LIMIT} from '../../data/widgets-mock.js';

// Stands in for messages(): messages.js imports the platform i18n, which needs a
// browser. Each string is its own text; formatters wrap their value so the test can see the call.
function stubMessages() {
  return {
    title: 'Leaderboard',
    fmt: {
      integer: (value) => `int(${value})`,
      percent: (value, digits) => `pct(${value},${digits ?? ''})`,
      number: (value, digits) => `num(${value},${digits})`,
      dateTime: (iso) => `dt(${iso})`
    },
    breadcrumbs: {overview: 'Overview', insights: 'Insights', leaderboard: 'Leaderboard'},
    heading: 'Widget leaderboard',
    lead: 'Lead',
    preview: 'Preview',
    dataAsOf: (text) => `As of ${text}`,
    period: (days) => (days === 1 ? 'vs previous day' : `vs previous ${days} days`),
    notices: {
      sample: {title: 'Sample data', message: 'Sample message'},
      live: {title: 'Partial', message: (rows) => `Scan limit ${rows}`}
    },
    presets: {'last-7': 'Last 7 days', 'last-14': 'Last 14 days', 'last-28': 'Last 28 days', 'last-60': 'Last 60 days', 'last-90': 'Last 90 days'},
    selects: {
      type: {label: 'Widget type', all: 'All types', action: 'Action', awareness: 'Awareness'},
      audience: {label: 'Audience', external: 'External', internal: 'Internal', all: 'All audiences'}
    },
    jtbd: {learn: 'Learn', support: 'Support', admin: 'Administer'},
    kpi: {
      signals: 'Signals received',
      reached: 'Users reached',
      impressions: 'Impressions',
      engagement: 'Engagement rate',
      completions: 'Completions',
      dismissRate: 'Dismiss rate',
      noComparison: 'No comparison'
    },
    funnel: {
      steps: {received: 'Received', shown: 'Shown', engaged: 'Engaged', completed: 'Completed after engaging'},
      shareOfReceived: (text) => `${text} of received`,
      shareOfShown: (text) => `${text} of shown`,
      shareOfEngaged: (text) => `${text} of engaged`,
      sideTiles: {
        ownCompletion: 'Completed on their own',
        dismissed: 'Dismissed',
        expired: 'Expired',
        neverShown: 'Never shown',
        stillOpen: 'Still open'
      }
    },
    table: {caption: (key, type, source) => `${key} · ${type} · ${source}`, note: 'Table note'},
    quickFilters: {
      all: 'All widgets',
      healthy: 'Top performers',
      under: 'Under-performing',
      ignored: 'Ignored',
      rejected: 'Most dismissed',
      dormant: 'Dormant',
      hidden: 'Never shown',
      low: 'Low sample'
    },
    health: {
      healthy: {label: 'Healthy', suggestion: 'Keep as is'},
      under: {label: 'Under-performing', suggestion: 'Rewrite'},
      ignored: {label: 'Ignored', suggestion: 'Check intent'},
      rejected: {label: 'Rejected', suggestion: 'Narrow'},
      hidden: {label: 'Never shown', suggestion: 'Review boost'},
      dormant: {label: 'Dormant', suggestion: 'Confirm source'},
      low: {label: 'Low sample', suggestion: 'Wait'}
    },
    types: {action: 'Action', awareness: 'Awareness'},
    lifecycle: {received: 'Received', shown: 'Shown', engaged: 'Engaged', completed: 'Completed', dismissed: 'Dismissed'},
    channels: {ctaLink: 'CTA link', ctaButton: 'CTA button', assistant: 'Assistant handoff', tagLink: 'Tag link', dismiss: 'Dismiss'}
  };
}

const BASE = '/aiux/dashboard-boilerplate';
const DEFAULT_STATE = {
  range: 'last-28',
  source: 'sample',
  type: 'all',
  audience: 'external',
  sources: ['Now Learning', 'Customer Service'],
  jtbd: ['learn'],
  test: false,
  quick: 'all',
  widget: ''
};
const RANGE_28 = {start: '2026-11-21', end: '2026-12-18', dynamicTimeRange: 'last-28'};
const ALL_WIDGETS = {type: 'all', audience: 'all', sources: [], jtbd: [], test: true};
const withState = (patch) => ({...DEFAULT_STATE, ...patch});

describe('toLeaderboardData before and during a load', () => {
  it('shows the sections as loading and keeps the table quick filters, with no drawer', () => {
    const data = toLeaderboardData(null, withState({}), stubMessages(), {basePath: BASE});
    assert.equal(data.kpis.state, 'loading');
    assert.equal(data.funnel.state, 'loading');
    assert.equal(data.changes.state, 'loading');
    assert.equal(data.table.state, 'loading');
    assert.equal(data.table.quickFilters.length, 8);
    assert.deepEqual(data.table.rows, []);
    assert.equal(data.initial.selectedId, null);
  });

  it('shows the sections as errors after a failed first load, and still carries the quick filters', () => {
    const data = toLeaderboardData(null, withState({}), stubMessages(), {basePath: BASE, error: true});
    assert.equal(data.kpis.state, 'error');
    assert.equal(data.table.state, 'error');
    assert.equal(data.table.quickFilters.length, 8);
    assert.equal(data.table.quickFilters[0].value, 'all');
  });
});

describe('toLeaderboardData with a result', () => {
  it('maps the sections, the rows and the quick filter seed', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {sources: ['Now Learning'], jtbd: ['learn']}});
    const data = toLeaderboardData(result, withState({quick: 'under'}), stubMessages(), {basePath: BASE});
    assert.equal(data.kpis.state, 'ready');
    assert.equal(data.kpis.items[0].label, 'Signals received');
    assert.equal(data.kpis.items.find((item) => item.label === 'Dismiss rate').sub, 'No comparison');
    assert.equal(data.table.rows.length, result.rows.length);
    const first = result.rows[0];
    assert.equal(data.table.rows[0].caption, `${first.key} · ${first.type === 'action' ? 'Action' : 'Awareness'} · ${first.source}`);
    assert.equal(data.table.note, 'Table note');
    assert.equal(data.initial.quickFilter, 'under');
    assert.equal(data.initial.selectedId, null);
  });

  it('opens the drawer on a known widget and closes it for an unknown one', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {sources: ['Now Learning'], jtbd: ['learn']}});
    const known = toLeaderboardData(result, withState({widget: 'learning_path_update'}), stubMessages(), {basePath: BASE});
    assert.equal(known.initial.selectedId, 'learning_path_update');
    const unknown = toLeaderboardData(result, withState({widget: 'nope'}), stubMessages(), {basePath: BASE});
    assert.equal(unknown.initial.selectedId, null);
    const hidden = toLeaderboardData(result, withState({widget: '__proto__'}), stubMessages(), {basePath: BASE});
    assert.equal(hidden.initial.selectedId, null);
  });

  it('builds the Edit in Admin link as an Admin widget query on the widget key', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {sources: ['Now Learning'], jtbd: ['learn']}});
    const data = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    const href = data.table.details.learning_credits.editHref;
    assert.equal(href, `${BASE}/admin?tab=widgets&query=key%3Aequals%3Alearning_credits`);
    const url = new URL(href, 'http://app.test');
    assert.equal(url.pathname, `${BASE}/admin`);
    assert.equal(url.searchParams.get('tab'), 'widgets');
    const conditions = decodeConditions(url.searchParams.get('query'), ALLOWED_FIELDS.widgets, ALLOWED_OPERATORS);
    assert.deepEqual(conditions, [{field: 'key', operator: 'equals', value: 'learning_credits'}]);
  });

  it('makes the Admin link return exactly that widget from the Admin query', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: ALL_WIDGETS});
    const data = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    for (const id of ['learning_credits', 'upgrade_avail', 'welcome_tour']) {
      const query = new URL(data.table.details[id].editHref, 'http://app.test').searchParams.get('query');
      const conditions = decodeConditions(query, ALLOWED_FIELDS.widgets, ALLOWED_OPERATORS);
      const page = await queryEntity({entity: 'widgets', conditions});
      assert.equal(page.pagination.total, 1, `${id}: ${page.pagination.total} rows`);
      assert.equal(page.rows[0].key, id);
    }
  });

  it('gives every detail a health, a suggestion and an edit link', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {type: 'all', sources: [], jtbd: [], test: true, audience: 'all'}});
    const data = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    const details = Object.values(data.table.details);
    assert.equal(details.length, result.rows.length);
    for (const detail of details) {
      assert.ok(detail.health.label && detail.suggestion.text && detail.editHref.startsWith(`${BASE}/admin?`));
    }
  });

  it('formats the first funnel step as the whole and the others as shares of the step before', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {sources: ['Now Learning'], jtbd: ['learn']}});
    const data = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    assert.equal(data.funnel.steps[0].stepText, 'pct(1,0)');
    assert.equal(data.funnel.steps[1].stepText, 'pct(' + result.funnel.steps[1].value / result.funnel.steps[0].value + ',0) of received');
  });

  it('uses the live notice for the live source and the sample notice otherwise', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {}});
    const sample = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    assert.equal(sample.source.mode, 'sample');
    assert.equal(sample.source.notice.type, 'info');
    const live = toLeaderboardData(result, withState({source: 'live'}), stubMessages(), {basePath: BASE});
    assert.equal(live.source.mode, 'live');
    assert.equal(live.source.notice.type, 'warning');
    assert.equal(live.source.notice.message, 'Scan limit int(50001)');
  });

  it('maps an empty result to empty rows and null rates without throwing', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: {sources: ['Store'], jtbd: ['admin']}});
    const data = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    assert.deepEqual(data.table.rows, []);
    assert.deepEqual(data.table.details, {});
    assert.equal(data.table.state, 'ready');
    assert.equal(data.kpis.items.find((item) => item.label === 'Engagement rate').value, null);
    assert.equal(data.funnel.steps[0].value, 0);
    assert.equal(data.funnel.steps[0].stepText, '—');
    assert.equal(data.filters.sources.options.find((option) => option.value === 'Store').count, 0);
  });

  it('gives each source option its count, and none while the result is loading', async () => {
    const result = await loadLeaderboard({range: RANGE_28, filters: ALL_WIDGETS});
    const data = toLeaderboardData(result, withState({}), stubMessages(), {basePath: BASE});
    assert.equal(data.filters.sources.options.find((option) => option.value === 'Store').count, result.sourceCounts.Store);
    const loading = toLeaderboardData(null, withState({}), stubMessages(), {basePath: BASE});
    assert.equal(loading.filters.sources.options[0].count, undefined);
  });

  it('shows the live scan limit from the mock constant', () => {
    const data = toLeaderboardData(null, withState({source: 'live'}), stubMessages(), {basePath: BASE});
    assert.equal(data.source.notice.message, `Scan limit int(${LIVE_SCAN_LIMIT})`);
  });
});

describe('toLeaderboardData filters', () => {
  it('reads the range token and echoes the selects and multi-selects', () => {
    const data = toLeaderboardData(null, withState({range: 'last-7', type: 'action', audience: 'all'}), stubMessages(), {basePath: BASE});
    assert.equal(data.filters.range.dynamicTimeRange, 'last-7');
    assert.equal(data.filters.range.start, '2026-12-12');
    assert.equal(data.filters.presets.length, 5);
    assert.deepEqual(data.filters.selects.map((select) => [select.id, select.value]), [
      ['type', 'action'],
      ['audience', 'all']
    ]);
    assert.deepEqual(data.filters.sources.value, ['Now Learning', 'Customer Service']);
    assert.deepEqual(data.filters.jtbd.value, ['learn']);
    assert.equal(data.filters.testTraffic, false);
  });

  it('builds the Admin link with the base path', () => {
    assert.equal(adminEditHref('', 'resume_learning'), '/admin?tab=widgets&query=key%3Aequals%3Aresume_learning');
  });
});

describe('toLeaderboardData period and filtered flag', () => {
  it('builds the KPI period text from the range length', () => {
    const data = toLeaderboardData(null, withState({}), stubMessages(), {basePath: BASE});
    assert.equal(data.kpis.periodText, 'vs previous 28 days');
    const week = toLeaderboardData(null, withState({range: 'last-7'}), stubMessages(), {basePath: BASE});
    assert.equal(week.kpis.periodText, 'vs previous 7 days');
  });

  it('counts a custom span inclusively and uses the singular for one day', () => {
    const span = toLeaderboardData(null, withState({range: '2026-12-01..2026-12-10'}), stubMessages(), {basePath: BASE});
    assert.equal(span.kpis.periodText, 'vs previous 10 days');
    const one = toLeaderboardData(null, withState({range: '2026-12-10..2026-12-10'}), stubMessages(), {basePath: BASE});
    assert.equal(one.kpis.periodText, 'vs previous day');
  });

  it('is not filtered at the defaults, and a loading or error table keeps the flag false', () => {
    assert.equal(toLeaderboardData(null, withState({}), stubMessages(), {basePath: BASE}).table.filtered, false);
    assert.equal(toLeaderboardData(null, withState({}), stubMessages(), {basePath: BASE, error: true}).table.filtered, false);
  });

  it('is filtered when any filter leaves its default, and ignores the order of the source and JTBD lists', () => {
    const filtered = (patch) => toLeaderboardData(null, withState(patch), stubMessages(), {basePath: BASE}).table.filtered;
    assert.equal(filtered({range: 'last-7'}), true);
    assert.equal(filtered({range: '2026-12-01..2026-12-10'}), true);
    assert.equal(filtered({type: 'action'}), true);
    assert.equal(filtered({audience: 'internal'}), true);
    assert.equal(filtered({sources: ['Customer Service']}), true);
    assert.equal(filtered({sources: ['Now Learning', 'Customer Service', 'Store']}), true);
    assert.equal(filtered({jtbd: ['learn', 'support']}), true);
    assert.equal(filtered({test: true}), true);
    assert.equal(filtered({quick: 'under'}), true);
    assert.equal(filtered({sources: ['Customer Service', 'Now Learning']}), false);
  });

  it('is not filtered by the source mode or the open widget', () => {
    const data = toLeaderboardData(null, withState({source: 'live', widget: 'nope'}), stubMessages(), {basePath: BASE});
    assert.equal(data.table.filtered, false);
  });
});
