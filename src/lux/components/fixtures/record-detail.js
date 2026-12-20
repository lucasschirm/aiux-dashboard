// RecordDetail board data (RecordDetail.dc.html script, with the tablet and mobile
// wrappers), in the `data` shape of templates/record-detail-template. Stories import
// these; the build excludes fixtures/ (aiux.json, .nowpackignore). Trace nodes,
// edges, turns and inspector fields come from trace.js; turn cards from content.js;
// the record header from summaries.js.
import {TRACE_EDGES, TRACE_NODES, TRACE_SPAN_MS, TRACE_TURNS, inspectorFor} from './trace.js';
import {TURNS} from './content.js';
import {RECORD_HEADER} from './summaries.js';

const TRACE_ID = '98354e68fbdd5750959ffda8beefdc1d';

// The session turn each graph filter value shows (value 0 is Turn 1).
const TURN_NUMBER = {'0': 1, '1': 2};

const INSPECTORS = Object.fromEntries(TRACE_NODES.map((node) => [node.id, inspectorFor(node.id)]));

const LONG_NODES = TRACE_NODES.map((node) => ({
  ...node,
  label: `${node.label} — a very long execution label that must wrap or truncate with the full text in its title`
}));

const LONG_TURNS = TURNS.map((turn) => ({
  ...turn,
  input: `${turn.input} ${'and then some more detail about the connection that keeps going '.repeat(3)}`,
  output: `${turn.output} ${'Follow the steps in the knowledge article, then restart the client. '.repeat(3)}`
}));

const BREADCRUMBS = [{label: 'Explore'}, {label: 'Records', href: '#records'}, {label: 'Conversation details'}];

const SCORE = {
  title: 'Human score · rubric v1',
  label: 'Assessment',
  value: 'needs-work',
  options: [
    {value: 'helpful', label: 'Helpful'},
    {value: 'needs-work', label: 'Needs work'},
    {value: 'incorrect', label: 'Incorrect'}
  ]
};


/**
 * The RecordDetail template data. Options: `view` is the starting tab, `state` a
 * section state (applied to the sections it names), `long` the 320 px text set.
 */
export function makeRecordDetailData({
  view = 'turns',
  summaryState = 'ready',
  turnsState = 'ready',
  turns,
  traceState = 'ready',
  traceNodes,
  traceMessage = '',
  summaryMessage = '',
  turnsMessage = '',
  stateHeading = '',
  lookupError = '',
  scoreStatus = null,
  turn = 'all',
  traceId = TRACE_ID,
  alertMessage = '1 tool execution failed (GSDR AI search tool, timeout). The failed path is highlighted in the tree and graph.',
  long = false
} = {}) {
  const nodes = traceNodes ?? (long ? LONG_NODES : TRACE_NODES);
  return {
    breadcrumbs: BREADCRUMBS,
    back: {label: 'Back to results', href: '#records'},
    traceId,
    lookup: lookupError ? {error: lookupError} : null,
    summary: {
      state: summaryState,
      stateMessage: summaryMessage,
      stateHeading,
      ...RECORD_HEADER,
      ...(long
        ? {
            heading: 'Newly onboarded user unable to log in to the support portal after the identity provider migration',
            meta: 'onecx_user018@example.com · Dec 18, 2026, 6:40 AM – 6:41 AM · Resolution Retriever and MyNow Hub CX Agent'
          }
        : {})
    },
    alert: alertMessage ? {message: alertMessage} : null,
    view,
    selectedId: 'gsdr',
    turns: {state: turnsState, stateMessage: turnsMessage, stateHeading, items: turns ?? (long ? LONG_TURNS : TURNS)},
    turn,
    trace: {
      state: traceState,
      stateMessage: traceMessage,
      stateHeading,
      nodes,
      edges: TRACE_EDGES,
      turns: TRACE_TURNS.map((option) => ({...option, n: TURN_NUMBER[option.value]})),
      span: TRACE_SPAN_MS,
      inspectors: INSPECTORS,
      captions: {trace: '18 recorded nodes · est. $0.14 generation cost (not billed)'}
    },
    score: {...SCORE, status: scoreStatus ?? {state: 'idle'}}
  };
}

export const RECORD_DETAIL_DATA = makeRecordDetailData();
