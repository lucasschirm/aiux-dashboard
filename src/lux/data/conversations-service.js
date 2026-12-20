// Mock service for the Records and Record detail pages. Every call is async and
// awaits mockLatency() once, so a real backend can replace it without touching the
// pages. Saved views and scores are in-memory and reset by resetMockStore().
import {mockLatency} from './mock/latency.js';
import {registerStore} from './mock/store.js';
import {MOCK_NOW} from './mock/now.js';
import {paginate} from './query.js';
import {
  AGENT_KEYS,
  AGENT_NAMES,
  CONVERSATION_STATES,
  CONVERSATIONS,
  SCORE_VALUES,
  SEED_SCORES,
  TIMEFRAMES
} from './conversations-mock.js';

const DAY_MS = 86_400_000;
const NOW_MS = Date.parse(MOCK_NOW);
const FILTER_KEYS = ['id', 'user', 'agent', 'state', 'timeframe'];
const BY_ID = new Map(CONVERSATIONS.map((conversation) => [conversation.id, conversation]));

const SEED_VIEWS = [
  {id: 'all', name: 'All conversations', scope: 'Default', values: {}},
  {id: 'faulted', name: 'Faulted this week', scope: 'Mine', values: {state: 'faulted', timeframe: '7'}},
  {id: 'cx', name: 'CX agent · open', scope: 'Team', values: {agent: 'cx', state: 'open'}},
  {id: 'handoffs', name: 'Retriever · last 7 days', scope: 'Mine', values: {agent: 'rr', timeframe: '7'}}
];

let views = [];
let viewCount = 0;
let scores = new Map();

function resetStore() {
  views = SEED_VIEWS.map((view) => ({...view, values: normaliseFilters(view.values)}));
  viewCount = 0;
  scores = new Map(Object.entries(SEED_SCORES).map(([id, seed]) => [id, {...seed}]));
}

registerStore(resetStore);
resetStore();

// Trims text, lower-cases the free-text filters and drops values outside the enums.
function normaliseFilters(filters = {}) {
  const text = (value) => (typeof value === 'string' ? value.trim() : '');
  const timeframe = String(filters.timeframe ?? '');
  return {
    id: text(filters.id).toLowerCase(),
    user: text(filters.user).toLowerCase(),
    agent: AGENT_KEYS.includes(filters.agent) ? filters.agent : '',
    state: CONVERSATION_STATES.includes(filters.state) ? filters.state : '',
    timeframe: TIMEFRAMES.includes(timeframe) ? timeframe : ''
  };
}

// Every filter that is set must match (AND). The timeframe keeps conversations last active within that many days.
function matchRows(filters) {
  const f = normaliseFilters(filters);
  const since = f.timeframe ? NOW_MS - Number(f.timeframe) * DAY_MS : null;
  return CONVERSATIONS.filter(
    (conversation) =>
      (!f.id || conversation.id.includes(f.id)) &&
      (!f.user || conversation.user.toLowerCase().includes(f.user)) &&
      (!f.agent || conversation.agents.includes(f.agent)) &&
      (!f.state || conversation.state === f.state) &&
      (since === null || Date.parse(conversation.lastAt) >= since)
  );
}

function toRow(conversation) {
  return {
    id: conversation.id,
    title: conversation.title,
    user: conversation.user,
    state: conversation.state,
    handoff: conversation.handoff,
    agents: conversation.agents.map((key) => AGENT_NAMES[key]),
    startedAt: conversation.startedAt,
    lastAt: conversation.lastAt
  };
}

/**
 * One page of conversations matching the filters, newest activity first. The page is clamped.
 * @param {{filters?: object, page?: number, pageSize?: number}} [query]
 * @returns {Promise<{rows: object[], total: number, page: number, pageCount: number}>}
 */
export async function queryConversations({filters = {}, page = 1, pageSize = 25} = {}) {
  await mockLatency();
  const matched = matchRows(filters);
  const {rows, page: current, pageCount, total} = paginate(matched, page, pageSize);
  return {rows: rows.map(toRow), total, page: current, pageCount};
}

/**
 * The number of conversations the filters match. Equals queryConversations(filters).total.
 * @param {object} filters
 * @returns {Promise<number>}
 */
export async function countConversations(filters = {}) {
  await mockLatency();
  return matchRows(filters).length;
}

/** The saved views, the four seeded ones first, each with its filter values. */
export async function listViews() {
  await mockLatency();
  return views.map((view) => ({...view, values: {...view.values}}));
}

/**
 * Appends a saved view with a new id.
 * @param {string} name
 * @param {object} values filter values (id, user, agent, state, timeframe)
 * @returns {Promise<{id: string, name: string, scope: string, values: object}>}
 */
export async function saveView(name, values = {}) {
  await mockLatency();
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) throw new TypeError('A saved view needs a name');
  viewCount += 1;
  const view = {id: `view-${viewCount}`, name: trimmed, scope: 'Mine', values: normaliseFilters(values)};
  views.push(view);
  return {...view, values: {...view.values}};
}

/**
 * The full record of one conversation, with the saved scores, or null when no
 * conversation has the id.
 * @param {string} id
 * @returns {Promise<object|null>}
 */
export async function getConversation(id) {
  await mockLatency();
  const conversation = BY_ID.get(id);
  if (!conversation) return null;
  return {
    ...structuredClone(conversation),
    scores: {...(scores.get(id) ?? {})}
  };
}

/**
 * Saves a human score for one node of a conversation. An empty score clears the
 * node's score ("Not scored").
 * @param {string} id
 * @param {string} nodeId
 * @param {string} score one of SCORE_VALUES, or '' to clear
 * @returns {Promise<{ok: true}>}
 */
export async function saveScore(id, nodeId, score) {
  await mockLatency();
  const conversation = BY_ID.get(id);
  if (!conversation) throw new Error(`Unknown conversation ${id}`);
  if (!conversation.trace.nodes.some((node) => node.id === nodeId)) {
    throw new Error(`Unknown node ${nodeId}`);
  }
  if (score !== '' && !SCORE_VALUES.includes(score)) throw new Error(`Unknown score ${score}`);
  if (score === '') delete scores.get(id)[nodeId];
  else scores.get(id)[nodeId] = score;
  return {ok: true};
}

export {FILTER_KEYS, normaliseFilters};
