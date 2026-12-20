import {attr, json} from '@playbook/story';
import './trace-tree.js';
import {TRACE_NODES} from '../../fixtures/trace.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-trace-tree';

const LONG_NODES = TRACE_NODES.map((node) => ({
  ...node,
  label: `${node.label} — a very long execution label that must wrap or truncate with the full text in its title attribute`
}));

const tree = ({nodes, selectedId, filter, label}) =>
  `<${TAG} nodes="${json(nodes)}" selected-id="${attr(selectedId)}" filter="${attr(filter)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Trace Tree',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {nodes: TRACE_NODES, selectedId: '', filter: '', label: 'Execution tree'},
  render: tree
};

export const Default = {};

export const Selected = {args: {selectedId: 'gsdr'}};

export const Filtered = {args: {selectedId: 'gsdr', filter: 'tool'}};

export const Empty = {args: {nodes: []}};

export const LongText = {args: {nodes: LONG_NODES, selectedId: 'gsdr'}};
