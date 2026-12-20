// Maps a conversation (the service's getConversation result) and the URL state to
// the record-detail-template `data`. Pure: no AIUX or lit imports, so node:test
// covers it.
import {SCORE_VALUES} from '../../../data/conversations-mock.js';

export const VIEWS = Object.freeze(['turns', 'tree', 'waterfall', 'graph']);
export const DEFAULT_VIEW = 'turns';

const TONES = {open: 'info', completed: 'success', faulted: 'error'};

// Milliseconds an instant lies after another, as an ISO string (UTC).
const instantAt = (iso, offsetMs) =>
  new Date(Date.parse(iso) + offsetMs).toISOString().replace(/\.\d{3}Z$/, 'Z');

/**
 * The node the trace shows selected: the URL's node when it names a node of this
 * conversation, else the first failed tool call, else the first node. '' for a
 * conversation with no nodes.
 */
export function selectedNodeId(conversation, nodeId) {
  const nodes = conversation?.trace?.nodes ?? [];
  if (nodeId && nodes.some((node) => node.id === nodeId)) return nodeId;
  const failed = nodes.find((node) => node.status === 'error' && node.kind === 'TOOL');
  return failed?.id ?? nodes[0]?.id ?? '';
}

function inspector(node, conversation, messages) {
  const failed = node.status === 'error';
  const isLlm = node.kind === 'LLM';
  const endMs = node.ms === null ? null : (node.start ?? 0) + node.ms;
  const firstTurn = conversation.turns[0] ?? {input: '', output: ''};
  const out = {
    id: node.id,
    kind: node.kind,
    label: node.label,
    status: failed ? 'error' : 'success',
    startedText:
      node.start === null ? messages.notRecorded : messages.startedAt(node.start, instantAt(conversation.startedAt, node.start)),
    latencyText: messages.duration(node.ms),
    type: messages.nodeTypes[node.kind] ?? node.kind,
    sourceId: node.sourceId ?? `${node.kind.toLowerCase()}:${node.id}…`,
    recordedText: node.start === null ? '—' : messages.recordedRange(node.start, endMs),
    request: isLlm
      ? firstTurn.input
      : node.id === 'gsdr'
        ? JSON.stringify({query: firstTurn.input, top_k: 5})
        : '{ "input": "…" }',
    requestTitle: isLlm ? messages.userLinked : messages.request,
    output: isLlm ? firstTurn.output : node.id === 'gsdr' ? messages.noOutput : '{ "status": "ok" }',
    outputTitle: isLlm ? messages.assistantLinked : messages.output,
    error: node.error ?? '',
    scores: failed
      ? [
          {label: messages.outcome(messages.outcomeFailed), tone: 'error'},
          {label: messages.metricNotScored(messages.relevance), tone: 'neutral'},
          {label: messages.metricNotScored(messages.groundedness), tone: 'neutral'}
        ]
      : [{label: messages.outcome(messages.outcomeCompleted), tone: 'success'}]
  };
  if (isLlm) {
    out.tokensText = messages.tokens(node.tokensIn, node.tokensOut);
    out.modelText = node.model;
    out.costText = messages.cost(node.costUsd);
  }
  return out;
}

function turnData(turn, messages) {
  const total = turn.steps.reduce((sum, step) => sum + step.ms, 0);
  const count = turn.steps.length;
  return {
    n: turn.n,
    input: turn.input,
    time: messages.clock(turn.at),
    agent: turn.agent,
    stepsText: count === 1 ? messages.stepsOne(total) : messages.stepsMany(count, total),
    open: turn.n === 1,
    steps: turn.steps,
    output: turn.output,
    options: turn.options,
    scores: turn.scores
  };
}

function summaryData(conversation, messages) {
  const {stats} = conversation;
  const toolsText =
    stats.toolErrors === 0
      ? messages.toolsNoError(stats.toolExecutions)
      : stats.toolErrors === 1
        ? messages.toolsOneError(stats.toolExecutions)
        : messages.toolsManyErrors(stats.toolExecutions, stats.toolErrors);
  const stateLabel = messages.stateLabels[conversation.state] ?? conversation.state;
  return {
    state: 'ready',
    stateMessage: '',
    heading: conversation.title,
    meta: messages.meta(conversation.user, conversation.startedAt, conversation.lastAt),
    copyValue: conversation.id,
    copyLabel: messages.copyLabel,
    chips: [
      {tone: TONES[conversation.state] ?? 'neutral', label: messages.stateChip(stateLabel)},
      {tone: 'neutral', label: messages.typeChip(conversation.type)},
      {tone: 'neutral', label: messages.deviceChip(conversation.device)},
      {tone: 'neutral', label: messages.topicChip(conversation.topic)}
    ],
    stats: [
      {label: messages.stats.messages, valueText: messages.messageCount(stats.messages, stats.userMessages)},
      {label: messages.stats.agentRuns, value: stats.agentRuns, format: 'integer'},
      {label: messages.stats.steps, value: stats.steps, format: 'integer'},
      {label: messages.stats.generations, value: stats.generations, format: 'integer'},
      {
        label: messages.stats.toolExecutions,
        valueText: toolsText,
        ...(stats.toolErrors > 0 ? {tone: 'warning'} : {})
      },
      {label: messages.stats.duration, valueText: messages.duration(conversation.trace.span)}
    ]
  };
}

function turnOptions(messages) {
  return [
    {value: 'all', label: messages.turnsAll},
    {value: '0', label: messages.turnN(1), n: 1},
    {value: '1', label: messages.turnN(2), n: 2},
    {value: 'outside', label: messages.outsideTurns}
  ];
}

function scoreData(conversation, selected, messages) {
  const options = [
    {value: '', label: messages.notScored},
    {value: 'helpful', label: messages.scoreHelpful},
    {value: 'needs-work', label: messages.scoreNeedsWork},
    {value: 'incorrect', label: messages.scoreIncorrect}
  ].filter((option) => option.value === '' || SCORE_VALUES.includes(option.value));
  return {
    title: messages.scoreTitle,
    label: messages.scoreLabel,
    value: conversation?.scores?.[selected] ?? '',
    options
  };
}

// The warning above the tabs: a failed ID lookup wins over the failed-tool warning.
function alertFor(lookupError, conversation, messages) {
  if (lookupError) return {message: lookupError};
  const errors = conversation?.stats?.toolErrors ?? 0;
  const failed = conversation?.trace?.nodes?.find((node) => node.status === 'error' && node.kind === 'TOOL');
  if (!errors || !failed) return null;
  const label = failed.label;
  const reason = failed.failure ?? '';
  return {
    message: errors === 1 ? messages.toolFailedOne(label, reason) : messages.toolFailedMany(errors, label, reason)
  };
}

function emptyScore(messages) {
  return {
    title: messages.scoreTitle,
    label: messages.scoreLabel,
    value: '',
    options: [{value: '', label: messages.notScored}]
  };
}

/**
 * Builds the record-detail-template `data`.
 *
 * With no conversation, the summary and the sections show a not-found state (the
 * load succeeded but no record has the id) or the error state (the load failed).
 * A failed ID lookup sets `lookupError`, which shows above the tabs.
 *
 * @param {object|null} conversation getConversation result, or null
 * @param {{view: string, turn: string, node: string}} state URL state
 * @param {ReturnType<typeof import('./messages.js').messages>} messages
 * @param {{basePath?: string, id?: string, error?: boolean, lookupError?: string}} [status]
 */
export function toRecordDetailData(conversation, state, messages, {basePath = '', id = '', error = false, lookupError = ''} = {}) {
  const breadcrumbs = [
    {label: messages.explore},
    {label: messages.records, href: `${basePath}/records`},
    {label: messages.details}
  ];
  const back = {label: messages.backToResults, href: `${basePath}/records`};
  const view = VIEWS.includes(state.view) ? state.view : DEFAULT_VIEW;

  if (!conversation) {
    const stateName = error ? 'error' : 'empty';
    const body = error ? messages.loadError : messages.notFound(id);
    return {
      breadcrumbs,
      back,
      traceId: id,
      summary: {state: stateName, stateMessage: body, heading: '', meta: '', copyValue: '', copyLabel: '', chips: [], stats: []},
      alert: lookupError ? {message: lookupError} : null,
      view,
      selectedId: '',
      turns: {state: stateName, stateMessage: body, items: []},
      trace: {
        state: stateName,
        stateMessage: body,
        nodes: [],
        edges: [],
        turns: [],
        span: 0,
        inspectors: {},
        captions: {trace: ''},
        selectedId: ''
      },
      score: emptyScore(messages)
    };
  }

  const selected = selectedNodeId(conversation, state.node);
  const nodes = conversation.trace.nodes.map(({id: nodeId, kind, label, status, ms, start, depth, turn}) => ({
    id: nodeId,
    kind,
    label,
    status,
    ms,
    start,
    depth,
    turn
  }));
  const inspectors = Object.fromEntries(
    conversation.trace.nodes.map((node) => [node.id, inspector(node, conversation, messages)])
  );
  const llm = conversation.trace.nodes.find((node) => node.kind === 'LLM');

  return {
    breadcrumbs,
    back,
    traceId: conversation.id,
    summary: summaryData(conversation, messages),
    alert: alertFor(lookupError, conversation, messages),
    view,
    selectedId: selected,
    turns: {state: 'ready', stateMessage: '', items: conversation.turns.map((turn) => turnData(turn, messages))},
    trace: {
      state: 'ready',
      stateMessage: '',
      nodes,
      edges: conversation.trace.edges,
      turns: turnOptions(messages),
      span: conversation.trace.span,
      inspectors,
      captions: {trace: messages.traceCaption(nodes.length, llm?.costUsd ?? 0)},
      selectedId: selected
    },
    score: scoreData(conversation, selected, messages)
  };
}

