import {formatValue} from '../shared/format.js';

// Trace data copied from the RecordDetail board (script `nodes`, `steps`, `pos`
// and the inspector fields). Stories import these; the build excludes fixtures/
// (aiux.json, .nowpackignore). Times are milliseconds from the trace start.
// `turn`: -1 = not part of a turn (always lit), 0 = Turn 1, 1 = Turn 2.

// The 10 execution steps of the resolution agent (board `steps`): [label, status, ms, start, turn].
const STEPS = [
  ['Check if current user is from support', 'success', 210, 0, 0],
  ['AI Agent', 'success', 3400, 210, 0],
  ['GSDR AI search tool', 'error', 5000, 3610, 0],
  ['AI Agent', 'success', 4100, 8610, 0],
  ['Show response to user', 'success', 120, 12710, 0],
  ['Present resolution choice', 'success', 95, 12830, 0],
  ['Wait for user widget interaction', 'success', 38000, 12925, 1],
  ['AI Agent', 'success', 2900, 50925, 1],
  ['CES survey', 'success', 120, 53825, 1],
  ['Show response to user', 'success', 110, 53945, 1]
];

/** The 18 recorded nodes. `status` is 'success' | 'error' | null. */
export const TRACE_NODES = [
  {id: 'plan', kind: 'PLAN', label: 'Default VA Workflow', status: 'error', ms: 64200, start: 0, depth: 0, turn: -1},
  {id: 'run', kind: 'RUN', label: 'Resolution Retriever', status: 'success', ms: 54055, start: 0, depth: 1, turn: -1},
  ...STEPS.map((s, i) => ({id: `s${i}`, kind: 'STEP', label: s[0], status: s[1], ms: s[2], start: s[3], depth: 2, turn: s[4]})),
  {id: 't0', kind: 'TOOL', label: 'Check if current user is from support', status: 'success', ms: 210, start: 0, depth: 1, turn: 0},
  {id: 'gsdr', kind: 'TOOL', label: 'GSDR AI search tool', status: 'error', ms: 5000, start: 3610, depth: 1, turn: 0},
  {id: 't2', kind: 'TOOL', label: 'Present resolution choice', status: 'success', ms: 95, start: 12830, depth: 1, turn: 0},
  {id: 't3', kind: 'TOOL', label: 'CES survey', status: 'success', ms: 120, start: 53825, depth: 1, turn: 1},
  {id: 'grp', kind: 'GROUP', label: 'Generation logs', status: 'success', ms: null, start: null, depth: 0, turn: -1},
  {id: 'llm', kind: 'LLM', label: '9 calls · 204,158 tokens · 26.1 s', status: 'success', ms: 26100, start: 210, depth: 1, turn: -1}
];

/** Span of the recorded trace in ms (board SPAN). */
export const TRACE_SPAN_MS = 64200;

/** Parent → child edges from the board: the plan fans out, each run step hangs off the run. */
export const TRACE_EDGES = [
  {from: 'plan', to: 'run'},
  {from: 'plan', to: 't0'},
  {from: 'plan', to: 'gsdr'},
  {from: 'plan', to: 't2'},
  {from: 'plan', to: 't3'},
  {from: 'grp', to: 'llm'},
  ...STEPS.map((_, i) => ({from: 'run', to: `s${i}`}))
];

/** Turn filter options. `all` lights every node; `outside` lights only nodes with no turn. */
export const TRACE_TURNS = [
  {value: 'all', label: 'All turns'},
  {value: '0', label: 'Turn 1'},
  {value: '1', label: 'Turn 2'},
  {value: 'outside', label: 'Outside turns'}
];

const ms = (value) => formatValue(value, 'duration');

const T0 = 'Dec 18, 6:40:12 AM';

const LLM_REQUEST = 'vpn access issue';
const LLM_OUTPUT = 'Here are a few things to check for VPN access…';
const GSDR_REQUEST = '{ "query": "vpn access issue", "top_k": 5, "filters": { "product": "any" } }';

/**
 * Inspector fields for one node, as the board computes them for its selection.
 * Returns the `node` property of node-inspector (scores, request and output are
 * already text, so the component renders them as-is).
 */
export function inspectorFor(id) {
  const node = TRACE_NODES.find((n) => n.id === id);
  if (!node) return null;
  const failed = node.status === 'error';
  const isLlm = node.kind === 'LLM';
  const endMs = node.ms === null ? null : (node.start ?? 0) + node.ms;
  const out = {
    id: node.id,
    kind: node.kind,
    label: node.label,
    status: failed ? 'error' : 'success',
    startedText: node.start === null ? 'not recorded' : `+${ms(node.start)} (${T0})`,
    latencyText: ms(node.ms),
    type: isLlm ? 'Generation' : node.kind === 'TOOL' ? 'Tool execution' : node.kind.charAt(0) + node.kind.slice(1).toLowerCase(),
    sourceId: node.id === 'gsdr' ? 'tool:3f9c1a7e…b20d' : `${node.kind.toLowerCase()}:${node.id}…`,
    recordedText: node.start === null ? '—' : `+${ms(node.start)} → ${endMs === null ? '—' : `+${ms(endMs)}`}`,
    request: node.id === 'gsdr' ? GSDR_REQUEST : isLlm ? LLM_REQUEST : '{ "input": "…" }',
    requestTitle: isLlm ? 'User · linked message' : 'Request',
    output: node.id === 'gsdr' ? 'No output payload (the call timed out).' : isLlm ? LLM_OUTPUT : '{ "status": "ok" }',
    outputTitle: isLlm ? 'Assistant · linked reply' : 'Output',
    error: failed && node.kind !== 'PLAN' ? 'Timeout after 5000 ms calling https://search-host/v2/query' : '',
    scores: failed
      ? [
          {label: 'Outcome: Failed', tone: 'error'},
          {label: 'Relevance: not scored', tone: 'neutral'},
          {label: 'Groundedness: not scored', tone: 'neutral'}
        ]
      : [{label: 'Outcome: Completed', tone: 'success'}]
  };
  if (isLlm) {
    out.tokensText = '18,402 → 611 tokens';
    out.modelText = 'Large model · v2';
    out.costText = '≈ $0.04';
  }
  return out;
}
