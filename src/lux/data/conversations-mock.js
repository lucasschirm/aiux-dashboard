// Seeded conversation dataset for the Records and Record detail pages. Pure data:
// no AIUX imports, timestamps counted back from MOCK_NOW.
import {createRandom} from './mock/random.js';
import {minutesBefore} from './mock/now.js';

export const CONVERSATION_COUNT = 240;

export const AGENT_NAMES = Object.freeze({
  cx: 'MyNow Hub CX Agent',
  rr: 'Resolution Retriever',
  kf: 'Knowledge Finder'
});
export const AGENT_KEYS = Object.freeze(Object.keys(AGENT_NAMES));
export const CONVERSATION_STATES = Object.freeze(['open', 'completed', 'faulted']);
export const TIMEFRAMES = Object.freeze(['7', '14', '28']);
export const SCORE_VALUES = Object.freeze(['helpful', 'needs-work', 'incorrect']);

// The conversation whose trace the detail board shows; it always has the failed tool call.
export const FIRST_CONVERSATION_ID = '98354e68fbdd5750959ffda8beefdc1d';

const USERS = [
  ...Array.from({length: 18}, (_, i) => `onecx_user${String(i + 1).padStart(3, '0')}@example.com`),
  'lucas.s',
  'pallavi.n',
  'ricky.c'
];

const TITLES = [
  'Show me list of cases',
  'Update case CS9775757',
  'how can I see my instances?',
  'Newly onboarded user unable to log in to the support portal',
  'ldap related issues',
  'file attachment issues',
  'The Update Record step in my flow is not executing even though…',
  'Plugin activation fails with an error, how do I fix it?',
  'Email reader job is stuck running for more than 2 hours',
  'show me onecx user013 cases',
  'can you get me the list of the users',
  "get me Ahmad's email address",
  'get my cases',
  'What was in the Australia release?',
  'vpn issues'
];

const OUTPUTS = [
  'Here are a few things to check for VPN access. Did this resolve your issue?',
  'I found the case and its latest update. Would you like the full history?',
  'The plugin needs its licence refreshed. Follow the steps in the knowledge article.',
  'I could not find a matching user. Try the email address instead.'
];

const FOLLOW_UPS = [
  'reset the client and it connects now, thanks',
  'that did not help, can you open a case',
  'yes please show me the details',
  'thanks, that is all I needed'
];

// The ten steps of the resolution agent, and the session turn each belongs to.
const STEP_LABELS = [
  'Check if current user is from support',
  'AI Agent',
  'GSDR AI search tool',
  'AI Agent',
  'Show response to user',
  'Present resolution choice',
  'Wait for user widget interaction',
  'AI Agent',
  'CES survey',
  'Show response to user'
];
const STEP_TURN = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1];
const GSDR_INDEX = 2;

const hexId = (random) =>
  Array.from({length: 32}, () => Math.floor(random.next() * 16).toString(16)).join('');

const groupThousands = (value) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const plusSeconds = (iso, seconds) =>
  new Date(Date.parse(iso) + seconds * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');

function stepDurations(random, failed) {
  return STEP_LABELS.map((label, index) => {
    if (index === GSDR_INDEX) return failed ? 5000 : random.int(300, 900);
    if (label === 'AI Agent') return random.int(2000, 5000);
    if (label.startsWith('Wait')) return random.int(20000, 40000);
    return random.int(50, 250);
  });
}

// The execution trace: the plan fans out to the run, the tools and the generation logs.
function buildTrace(random, failed, agentKey) {
  const durations = stepDurations(random, failed);
  let cursor = 0;
  const steps = STEP_LABELS.map((label, index) => {
    const start = cursor;
    const ms = durations[index];
    cursor += ms;
    const isGsdr = index === GSDR_INDEX;
    return {
      id: `s${index}`,
      label,
      status: isGsdr && failed ? 'error' : 'success',
      ms,
      start,
      turn: STEP_TURN[index],
      isGsdr
    };
  });
  const span = cursor;
  const step = (index) => steps[index];
  const tool = (id, label, source, status = 'success') => ({
    id,
    kind: 'TOOL',
    label,
    status,
    ms: source.ms,
    start: source.start,
    depth: 1,
    turn: source.turn,
    sourceId: `tool:${id}…`
  });
  const llmMs = random.int(20000, 30000);
  const calls = 9;
  const tokensIn = random.int(15000, 20000);
  const tokensOut = random.int(500, 900);
  const nodes = [
    {id: 'plan', kind: 'PLAN', label: 'Default VA Workflow', status: failed ? 'error' : 'success', ms: span, start: 0, depth: 0, turn: -1},
    {id: 'run', kind: 'RUN', label: AGENT_NAMES[agentKey], status: 'success', ms: span, start: 0, depth: 1, turn: -1},
    ...steps.map((s) => ({
      id: s.id,
      kind: 'STEP',
      label: s.label,
      status: s.status,
      ms: s.ms,
      start: s.start,
      depth: 2,
      turn: s.turn
    })),
    tool('t0', step(0).label, step(0), 'success'),
    {
      ...tool('gsdr', step(GSDR_INDEX).label, step(GSDR_INDEX), failed ? 'error' : 'success'),
      error: failed ? 'Timeout after 5000 ms calling https://search-host/v2/query' : '',
      failure: failed ? 'timeout' : ''
    },
    tool('t2', step(5).label, step(5)),
    tool('t3', step(8).label, step(8)),
    {id: 'grp', kind: 'GROUP', label: 'Generation logs', status: 'success', ms: null, start: null, depth: 0, turn: -1},
    {
      id: 'llm',
      kind: 'LLM',
      label: `${calls} calls · ${groupThousands(tokensIn + tokensOut)} tokens · ${(llmMs / 1000).toFixed(1)} s`,
      status: 'success',
      ms: llmMs,
      start: step(0).start + step(0).ms,
      depth: 1,
      turn: -1,
      tokensIn,
      tokensOut,
      costUsd: Math.round(tokensIn / 500) / 100,
      model: 'Large model · v2'
    }
  ];
  const edges = [
    {from: 'plan', to: 'run'},
    {from: 'plan', to: 't0'},
    {from: 'plan', to: 'gsdr'},
    {from: 'plan', to: 't2'},
    {from: 'plan', to: 't3'},
    {from: 'grp', to: 'llm'},
    ...steps.map((s) => ({from: 'run', to: s.id}))
  ];
  return {nodes, edges, span, steps};
}

function buildConversation(index, random) {
  const first = index === 0;
  const id = first ? FIRST_CONVERSATION_ID : hexId(random);
  const failed = first || random.next() < 0.25;
  const state = first ? 'open' : failed ? 'faulted' : random.pick(['open', 'completed']);
  const agents = first ? ['rr'] : random.pick([['cx'], ['rr'], ['kf'], ['cx', 'rr']]);
  const lastAgo = first ? 0 : random.int(0, 40320);
  const duration = first ? 1 : random.int(1, 30);
  const lastAt = minutesBefore(lastAgo);
  const startedAt = minutesBefore(lastAgo + duration);
  const trace = buildTrace(random, failed, agents[0]);
  const title = first ? 'vpn access issue' : random.pick(TITLES);
  const turnOneOutput = first ? OUTPUTS[0] : random.pick(OUTPUTS);
  const turns = [
    {
      n: 1,
      input: title,
      at: startedAt,
      agent: AGENT_NAMES[agents[0]],
      output: turnOneOutput,
      options: ['This resolved my issue', 'Create a case'],
      scores: [{label: 'No action · typed', tone: 'neutral'}],
      steps: trace.steps.filter((s) => s.turn === 0).map(({label, status, ms}) => ({label, status, ms}))
    },
    {
      n: 2,
      input: first ? FOLLOW_UPS[0] : random.pick(FOLLOW_UPS),
      at: plusSeconds(startedAt, 51),
      agent: AGENT_NAMES[agents[0]],
      output: 'Thanks. How easy was it to get help today?',
      options: ['1–5 rating'],
      scores: [
        {label: 'Resolved', tone: 'success'},
        {label: 'CES 4/5', tone: 'info'}
      ],
      steps: trace.steps.filter((s) => s.turn === 1).map(({label, status, ms}) => ({label, status, ms}))
    }
  ];
  const scores = failed ? {gsdr: first ? 'needs-work' : random.pick(['helpful', 'needs-work', 'incorrect'])} : {};
  return {
    id,
    title,
    user: first ? 'onecx_user018@example.com' : random.pick(USERS),
    state,
    handoff: first ? false : random.next() < 0.2,
    agents,
    startedAt,
    lastAt,
    type: 'interactive',
    device: 'mobile web',
    topic: 'system',
    turns,
    trace: {nodes: trace.nodes, edges: trace.edges, span: trace.span},
    stats: {messages: 17, userMessages: 2, agentRuns: 1, steps: 10, generations: 9, toolExecutions: 4, toolErrors: failed ? 1 : 0},
    scores
  };
}

// Newest first, as the Records list shows them.
export const CONVERSATIONS = (() => {
  const random = createRandom(2026);
  const list = Array.from({length: CONVERSATION_COUNT}, (_, index) => buildConversation(index, random));
  return Object.freeze(list.sort((a, b) => (a.lastAt < b.lastAt ? 1 : a.lastAt > b.lastAt ? -1 : 0)));
})();

// Seed scores per conversation, copied into the service's store on reset.
export const SEED_SCORES = Object.freeze(
  Object.fromEntries(CONVERSATIONS.map((conversation) => [conversation.id, conversation.scores]))
);
