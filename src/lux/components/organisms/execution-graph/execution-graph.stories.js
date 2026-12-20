import {attr, json} from '@playbook/story';
import './execution-graph.js';
import {TRACE_EDGES, TRACE_NODES, TRACE_TURNS} from '../../fixtures/trace.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-execution-graph';

const LONG_NODES = TRACE_NODES.map((node) => ({
  ...node,
  label: `${node.label} — a very long execution label that must wrap or truncate with the full text in its title`
}));

const graph = ({nodes, edges, turns, selectedId, turnFilter}) =>
  `<${TAG} nodes="${json(nodes)}" edges="${json(edges)}" turns="${json(turns)}" selected-id="${attr(selectedId)}" turn-filter="${attr(turnFilter)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Execution Graph',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {nodes: TRACE_NODES, edges: TRACE_EDGES, turns: TRACE_TURNS, selectedId: '', turnFilter: 'all'},
  render: graph
};

export const Default = {};

export const Empty = {args: {nodes: [], edges: []}};

export const LongText = {args: {nodes: LONG_NODES}};

export const TurnFiltered = {args: {turnFilter: '0'}};

export const Selected = {args: {selectedId: 'gsdr'}};
