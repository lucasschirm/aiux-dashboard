import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {CONVERSATIONS, FIRST_CONVERSATION_ID} from '../../../data/conversations-mock.js';
import {selectedNodeId, toRecordDetailData} from './view-model.js';

// Stand-in messages: a call returns "name(args)", a property read returns the path.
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
const text = (value) => String(value);

const first = CONVERSATIONS[0];
const state = (overrides = {}) => ({view: 'turns', turn: '', node: '', ...overrides});
const BASE = '/aiux/dashboard-boilerplate';

describe('selectedNodeId', () => {
  it('honours a node of this conversation', () => {
    assert.equal(selectedNodeId(first, 't2'), 't2');
  });

  it('falls back to the first failed tool call for an unknown node', () => {
    assert.equal(selectedNodeId(first, 'nope'), 'gsdr');
    assert.equal(selectedNodeId(first, ''), 'gsdr');
  });

  it('falls back to the first node when nothing failed', () => {
    const healthy = {trace: {nodes: [{id: 'plan', kind: 'PLAN', status: 'success'}, {id: 'run', kind: 'RUN'}]}};
    assert.equal(selectedNodeId(healthy, ''), 'plan');
  });

  it('gives an empty id for a conversation with no nodes', () => {
    assert.equal(selectedNodeId({trace: {nodes: []}}, ''), '');
    assert.equal(selectedNodeId({}, ''), '');
  });
});

describe('toRecordDetailData for a found conversation', () => {
  it('shows the ready sections, the default node and the failed-tool warning', () => {
    const data = toRecordDetailData(first, state(), messages, {basePath: BASE, id: FIRST_CONVERSATION_ID});
    assert.equal(data.summary.state, 'ready');
    assert.equal(data.summary.heading, 'vpn access issue');
    assert.equal(data.summary.copyValue, FIRST_CONVERSATION_ID);
    assert.equal(data.turns.items.length, 2);
    assert.equal(data.turns.items[0].open, true);
    assert.equal(data.turns.items[1].open, false);
    assert.equal(data.selectedId, 'gsdr');
    assert.equal(data.trace.selectedId, 'gsdr');
    assert.equal(text(data.alert.message), 'toolFailedOne(GSDR AI search tool,timeout)');
    assert.equal(data.score.value, 'needs-work');
  });

  it('gives the breadcrumbs and back link to the records list under the base path', () => {
    const data = toRecordDetailData(first, state(), messages, {basePath: BASE, id: FIRST_CONVERSATION_ID});
    assert.equal(data.back.href, `${BASE}/records`);
    assert.equal(data.breadcrumbs[1].href, `${BASE}/records`);
    assert.equal(data.breadcrumbs.at(-1).href, undefined);
  });

  it('passes the URL view through and falls back to turns for an unknown view', () => {
    assert.equal(toRecordDetailData(first, state({view: 'graph'}), messages).view, 'graph');
    assert.equal(toRecordDetailData(first, state({view: 'xray'}), messages).view, 'turns');
  });

  it('selects the node named in the URL', () => {
    const data = toRecordDetailData(first, state({view: 'graph', node: 't2'}), messages);
    assert.equal(data.trace.selectedId, 't2');
    assert.equal(data.score.value, '');
  });

  it('describes the failed tool call in its inspector', () => {
    const data = toRecordDetailData(first, state(), messages);
    const inspector = data.trace.inspectors.gsdr;
    assert.equal(inspector.status, 'error');
    assert.equal(inspector.error, 'Timeout after 5000 ms calling https://search-host/v2/query');
    assert.equal(text(inspector.output), 'noOutput');
    assert.match(inspector.request, /"query"/);
    assert.equal(inspector.scores[0].tone, 'error');
  });

  it('gives a generation its token, model and cost text', () => {
    const data = toRecordDetailData(first, state(), messages);
    const llm = data.trace.inspectors.llm;
    assert.equal(text(llm.type), 'nodeTypes.LLM');
    assert.equal(llm.modelText, 'Large model · v2');
    assert.ok(llm.tokensText.startsWith('tokens('));
  });

  it('reflects a saved score for the selected node', () => {
    const data = toRecordDetailData({...first, scores: {gsdr: 'helpful'}}, state(), messages);
    assert.equal(data.score.value, 'helpful');
  });

  it('shows the lookup message instead of the failed-tool warning', () => {
    const data = toRecordDetailData(first, state(), messages, {lookupError: 'No match for xyz'});
    assert.equal(data.alert.message, 'No match for xyz');
  });

  it('has an alert with no failed tool call', () => {
    const healthy = {...first, stats: {...first.stats, toolErrors: 0}};
    assert.equal(toRecordDetailData(healthy, state(), messages).alert, null);
  });
});

describe('toRecordDetailData without a conversation', () => {
  it('shows the not-found state with a back link to the records list', () => {
    const data = toRecordDetailData(null, state(), messages, {basePath: BASE, id: 'nope'});
    assert.equal(data.summary.state, 'empty');
    assert.equal(text(data.summary.stateMessage), 'notFound(nope)');
    assert.equal(data.turns.items.length, 0);
    assert.equal(data.trace.nodes.length, 0);
    assert.equal(data.back.href, `${BASE}/records`);
    assert.equal(data.alert, null);
  });

  it('shows the error state when the load failed', () => {
    const data = toRecordDetailData(null, state(), messages, {id: 'nope', error: true});
    assert.equal(data.summary.state, 'error');
    assert.equal(text(data.summary.stateMessage), 'loadError');
  });

  it('keeps a failed lookup message visible on the not-found page', () => {
    const data = toRecordDetailData(null, state(), messages, {id: 'nope', lookupError: 'lookup'});
    assert.equal(data.alert.message, 'lookup');
  });
});

describe('degenerate conversations', () => {
  it('handles a conversation with no turns or nodes', () => {
    const empty = {
      ...first,
      turns: [],
      trace: {nodes: [], edges: [], span: 0},
      stats: {...first.stats, toolErrors: 0},
      scores: {}
    };
    const data = toRecordDetailData(empty, state({node: 'x'}), messages);
    assert.deepEqual(data.turns.items, []);
    assert.equal(data.trace.selectedId, '');
    assert.deepEqual(data.trace.nodes, []);
    assert.equal(data.score.value, '');
  });
});
