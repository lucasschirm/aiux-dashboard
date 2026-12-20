import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {effectiveFilters, toRecordsData} from './view-model.js';

// Stand-in messages: a call returns "name(args)", a property read returns the
// path, so tests can see which string the view model picked.
function stub(path = []) {
  const call = (...args) => `${path.join('.')}(${args.map(String).join(',')})`;
  return new Proxy(call, {
    get(_, key) {
      if (key === Symbol.toPrimitive || key === 'toString') return () => path.join('.');
      return stub([...path, String(key)]);
    }
  });
}
const messages = stub();

const state = (overrides = {}) => ({
  q: '',
  user: '',
  agent: '',
  state: '',
  days: '',
  view: '',
  page: 1,
  size: '25',
  ...overrides
});

const row = (id, extra = {}) => ({
  id,
  title: `title ${id}`,
  user: 'lucas.s',
  state: 'open',
  handoff: false,
  agents: ['Resolution Retriever'],
  startedAt: '2026-12-18T06:00:00Z',
  lastAt: '2026-12-18T06:41:00Z',
  ...extra
});

const views = [
  {id: 'all', name: 'All conversations', scope: 'Default', values: {}},
  {id: 'cx', name: 'CX agent · open', scope: 'Team', values: {agent: 'cx', state: 'open'}}
];

const result = (rows = [row('r1'), row('r2')], extra = {}) => ({
  rows,
  total: 240,
  page: 1,
  pageCount: 10,
  views,
  filters: {id: '', user: '', agent: '', state: '', timeframe: ''},
  ...extra
});

describe('effectiveFilters', () => {
  it('takes the filters from the URL when there is no view', () => {
    assert.deepEqual(effectiveFilters(state({agent: 'rr', days: '7'}), views), {
      id: '',
      user: '',
      agent: 'rr',
      state: '',
      timeframe: '7'
    });
  });

  it('fills the filters the URL leaves at their default from the named view', () => {
    assert.deepEqual(effectiveFilters(state({view: 'cx'}), views), {
      id: '',
      user: '',
      agent: 'cx',
      state: 'open',
      timeframe: ''
    });
  });

  it('lets a filter written in the URL win over the view', () => {
    const filters = effectiveFilters(state({view: 'cx', state: 'completed'}), views);
    assert.equal(filters.state, 'completed');
    assert.equal(filters.agent, 'cx');
  });

  it('ignores an unknown view id', () => {
    assert.equal(effectiveFilters(state({view: 'nope'}), views).agent, '');
  });
});

describe('toRecordsData', () => {
  it('shows the default state: ready results, All conversations, the page links', () => {
    const data = toRecordsData(result(), state(), messages, {basePath: '/aiux/dashboard-boilerplate'});
    assert.equal(data.results.state, 'ready');
    assert.equal(data.viewId, 'all');
    assert.deepEqual(data.chips, []);
    assert.equal(data.results.rows.length, 2);
    assert.equal(data.results.rows[0].href, '/aiux/dashboard-boilerplate/records/r1');
    assert.equal(data.results.rows[0].traceHref, '/aiux/dashboard-boilerplate/records/r1');
    assert.deepEqual(data.pagination, {page: 1, pageCount: 10, pageSize: 25});
    assert.equal(data.results.countText, 'countText.total(240)');
  });

  it('shows the loading state with no result yet', () => {
    const data = toRecordsData(null, state(), messages);
    assert.equal(data.results.state, 'loading');
    assert.deepEqual(data.results.rows, []);
    assert.equal(data.resultCount, null);
  });

  it('shows the error state, with the load message, when the load failed', () => {
    const data = toRecordsData(null, state(), messages, {error: true});
    assert.equal(data.results.state, 'error');
    assert.equal(String(data.results.stateMessage), 'loadError');
  });

  it('shows the no-match hint for an empty result under filters', () => {
    const data = toRecordsData(
      result([], {total: 0, pageCount: 1, filters: {id: 'zzz', user: '', agent: '', state: '', timeframe: ''}}),
      state({q: 'zzz'}),
      messages
    );
    assert.equal(data.results.state, 'empty');
    assert.equal(String(data.results.stateMessage), 'noMatchHint');
    assert.equal(data.chips.length, 1);
  });

  it('shows the no-conversations message for an empty result with no filters', () => {
    const data = toRecordsData(result([], {total: 0, pageCount: 1}), state(), messages);
    assert.equal(String(data.results.stateMessage), 'noConversations');
  });

  it('names the saved view in the URL when the filters in force are exactly its values', () => {
    assert.equal(toRecordsData(result(), state({view: 'cx', agent: 'cx', state: 'open'}), messages).viewId, 'cx');
    assert.equal(toRecordsData(result(), state({view: 'cx'}), messages).viewId, 'cx');
  });

  it('is Custom when a URL filter differs from the named view', () => {
    const data = toRecordsData(result(), state({view: 'cx', state: 'completed'}), messages);
    assert.equal(data.viewId, '');
    assert.equal(data.applied.agent, 'cx');
    assert.equal(data.applied.state, 'completed');
  });

  it('is Custom when filters are applied without a known view', () => {
    assert.equal(toRecordsData(result(), state({agent: 'rr'}), messages).viewId, '');
  });

  it('falls back to All conversations for an unknown view with no filters', () => {
    assert.equal(toRecordsData(result(), state({view: 'nope'}), messages).viewId, 'all');
  });

  it('names a view whose saved user is lower-case when the URL has the same user in another case', () => {
    // saveView stores the values cleaned (lower-cased); the URL keeps what the user typed.
    const saved = [{id: 'view-1', name: 'View 5', scope: 'Mine', values: {user: 'lucas'}}];
    const data = toRecordsData(result([], {views: [...views, ...saved]}), state({view: 'view-1', user: 'Lucas'}), messages);
    assert.equal(data.viewId, 'view-1');
    assert.equal(data.applied.user, 'Lucas');
  });

  it('is Custom when the URL user differs from the saved view after cleaning, not only by case', () => {
    const saved = [{id: 'view-1', name: 'View 5', scope: 'Mine', values: {user: 'lucas'}}];
    const data = toRecordsData(result([], {views: [...views, ...saved]}), state({view: 'view-1', user: ' Lucas.S '}), messages);
    assert.equal(data.viewId, '');
  });

  it('builds one chip per applied filter, in filter order', () => {
    const data = toRecordsData(
      result(),
      state({q: 'abc', user: 'lucas', agent: 'cx', state: 'faulted', days: '7'}),
      messages
    );
    assert.deepEqual(
      data.chips.map((chip) => chip.id),
      ['id', 'user', 'agent', 'state', 'timeframe']
    );
    assert.equal(data.applied.id, 'abc');
    assert.equal(data.applied.timeframe, '7');
  });

  it('passes the density through and falls back to table for an unknown value', () => {
    assert.equal(toRecordsData(result(), state(), messages, {density: 'cards'}).density, 'cards');
    assert.equal(toRecordsData(result(), state(), messages, {density: 'bogus'}).density, 'table');
  });

  it('passes the draft count through', () => {
    assert.equal(toRecordsData(result(), state(), messages, {resultCount: 17}).resultCount, 17);
  });

  it('keeps the page clamped by the service result', () => {
    const data = toRecordsData(result([row('r1')], {page: 3, pageCount: 4}), state({page: 9, size: '50'}), messages);
    assert.deepEqual(data.pagination, {page: 3, pageCount: 4, pageSize: 50});
  });

  it('lists the fields with a blank option first in each select', () => {
    const data = toRecordsData(result(), state(), messages);
    const selects = data.fields.filter((field) => field.type === 'select');
    assert.equal(selects.length, 3);
    for (const field of selects) assert.equal(field.options[0].value, '');
  });
});
