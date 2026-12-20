import {attr, json} from '@playbook/story';
import './waterfall-chart.js';
import {TRACE_NODES, TRACE_SPAN_MS} from '../../fixtures/trace.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-waterfall-chart';

const LONG_NODES = TRACE_NODES.map((node) => ({
  ...node,
  label: `${node.label} — a very long execution label that must wrap or truncate with the full text in its title attribute`
}));

const waterfall = ({nodes, span, ticks, selectedId, label}) =>
  `<${TAG} nodes="${json(nodes)}" span="${attr(span)}" ticks="${attr(ticks)}" selected-id="${attr(selectedId)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Waterfall Chart',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {nodes: TRACE_NODES, span: TRACE_SPAN_MS, ticks: 4, selectedId: '', label: 'Execution timeline'},
  render: waterfall
};

export const Default = {};

export const Selected = {args: {selectedId: 'gsdr'}};

// A zero span and nodes with no start or duration: bars stay finite and untimed nodes are counted.
export const EdgeValues = {
  args: {
    span: 0,
    nodes: [
      {id: 'z', kind: 'STEP', label: 'Zero duration step', status: 'success', ms: 0, start: 0, depth: 0, turn: -1},
      {id: 'u', kind: 'GROUP', label: 'Untimed group', status: null, ms: null, start: null, depth: 0, turn: -1}
    ]
  }
};

export const Empty = {args: {nodes: []}};

export const LongText = {args: {nodes: LONG_NODES, selectedId: 'gsdr'}};
