import {afterEach, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  countConversations,
  getConversation,
  listViews,
  queryConversations,
  saveScore,
  saveView
} from './conversations-service.js';
import {CONVERSATIONS, FIRST_CONVERSATION_ID} from './conversations-mock.js';
import {resetMockStore} from './mock/store.js';
import {resetMockLatency} from './mock/latency.js';

afterEach(() => resetMockStore());

describe('conversations dataset', () => {
  it('has 240 conversations, newest activity first, the first one with a failed tool call', () => {
    assert.equal(CONVERSATIONS.length, 240);
    assert.equal(CONVERSATIONS[0].id, FIRST_CONVERSATION_ID);
    assert.equal(CONVERSATIONS[0].trace.nodes.find((node) => node.id === 'gsdr').status, 'error');
    for (let i = 1; i < CONVERSATIONS.length; i += 1) {
      assert.ok(CONVERSATIONS[i - 1].lastAt >= CONVERSATIONS[i].lastAt);
    }
  });
});

describe('queryConversations', () => {
  it('returns the first page of the default size with the full total', async () => {
    const result = await queryConversations({});
    assert.equal(result.rows.length, 25);
    assert.equal(result.total, 240);
    assert.equal(result.pageCount, 10);
    assert.equal(result.page, 1);
  });

  it('combines filters with AND: every row matches every filter', async () => {
    const filters = {state: 'faulted', agent: 'rr', timeframe: '28'};
    const result = await queryConversations({filters, pageSize: 100});
    assert.ok(result.total > 0);
    for (const row of result.rows) {
      assert.equal(row.state, 'faulted');
      assert.ok(row.agents.includes('Resolution Retriever'));
    }
    const both = await countConversations(filters);
    const onlyState = await countConversations({state: 'faulted'});
    assert.ok(both <= onlyState);
  });

  it('clamps a page beyond the last page and a page below 1', async () => {
    assert.equal((await queryConversations({page: 999, pageSize: 50})).page, 5);
    assert.equal((await queryConversations({page: 0})).page, 1);
  });

  it('keeps only the rows active within the timeframe', async () => {
    const result = await queryConversations({filters: {timeframe: '7'}, pageSize: 100});
    const cutoff = Date.parse('2026-12-18T06:41:22Z') - 7 * 86_400_000;
    assert.ok(result.rows.every((row) => Date.parse(row.lastAt) >= cutoff));
  });

  it('returns no rows for a search that matches nothing', async () => {
    const result = await queryConversations({filters: {id: 'zzz-no-match'}});
    assert.equal(result.total, 0);
    assert.deepEqual(result.rows, []);
    assert.equal(result.pageCount, 1);
  });
});

describe('countConversations', () => {
  it('equals queryConversations(filters).total for each draft', async () => {
    const drafts = [{}, {state: 'open'}, {agent: 'cx', timeframe: '14'}, {user: 'lucas'}, {id: 'zzz'}];
    for (const filters of drafts) {
      const counted = await countConversations(filters);
      const queried = await queryConversations({filters});
      assert.equal(counted, queried.total, JSON.stringify(filters));
    }
  });
});

describe('saved views', () => {
  it('starts with the four seeded views, each with its values', async () => {
    const views = await listViews();
    assert.deepEqual(
      views.map((view) => view.id),
      ['all', 'faulted', 'cx', 'handoffs']
    );
    assert.deepEqual(views[1].values, {id: '', user: '', agent: '', state: 'faulted', timeframe: '7'});
  });

  it('appends a saved view with a new id that persists until the store is reset', async () => {
    const saved = await saveView('Night shift', {state: 'open', user: '  Lucas '});
    assert.equal(saved.name, 'Night shift');
    assert.notEqual(saved.id, 'all');
    assert.deepEqual(saved.values, {id: '', user: 'lucas', agent: '', state: 'open', timeframe: ''});
    assert.equal((await listViews()).at(-1).id, saved.id);
    resetMockStore();
    assert.equal((await listViews()).length, 4);
  });

  it('gives each saved view its own id', async () => {
    const first = await saveView('One', {});
    const second = await saveView('Two', {});
    assert.notEqual(first.id, second.id);
  });

  it('rejects a view without a name', async () => {
    await assert.rejects(saveView('   ', {}), TypeError);
  });
});

describe('getConversation', () => {
  it('returns null for an unknown id', async () => {
    assert.equal(await getConversation('nope'), null);
  });

  it('returns the full record with the saved scores', async () => {
    const record = await getConversation(FIRST_CONVERSATION_ID);
    assert.equal(record.id, FIRST_CONVERSATION_ID);
    assert.equal(record.turns.length, 2);
    assert.deepEqual(record.scores, {gsdr: 'needs-work'});
  });

  it('returns a copy that a caller cannot use to change the dataset', async () => {
    const record = await getConversation(FIRST_CONVERSATION_ID);
    record.trace.nodes.length = 0;
    record.scores.gsdr = 'helpful';
    const again = await getConversation(FIRST_CONVERSATION_ID);
    assert.equal(again.trace.nodes.length, 18);
    assert.equal(again.scores.gsdr, 'needs-work');
  });
});

describe('saveScore', () => {
  it('stores the score for the node and returns ok', async () => {
    assert.deepEqual(await saveScore(FIRST_CONVERSATION_ID, 'gsdr', 'helpful'), {ok: true});
    assert.equal((await getConversation(FIRST_CONVERSATION_ID)).scores.gsdr, 'helpful');
  });

  it('rejects an unknown conversation, an unknown node and an unknown score', async () => {
    await assert.rejects(saveScore('nope', 'gsdr', 'helpful'));
    await assert.rejects(saveScore(FIRST_CONVERSATION_ID, 'no-such-node', 'helpful'));
    await assert.rejects(saveScore(FIRST_CONVERSATION_ID, 'gsdr', 'five-stars'));
    assert.equal((await getConversation(FIRST_CONVERSATION_ID)).scores.gsdr, 'needs-work');
  });

  it('clears the score for the node when the value is empty (Not scored)', async () => {
    assert.deepEqual(await saveScore(FIRST_CONVERSATION_ID, 'gsdr', ''), {ok: true});
    assert.equal((await getConversation(FIRST_CONVERSATION_ID)).scores.gsdr, undefined);
  });

  it('restores the seeded score after the store is reset', async () => {
    await saveScore(FIRST_CONVERSATION_ID, 'gsdr', 'incorrect');
    resetMockStore();
    assert.equal((await getConversation(FIRST_CONVERSATION_ID)).scores.gsdr, 'needs-work');
  });
});

afterEach(() => resetMockLatency());
