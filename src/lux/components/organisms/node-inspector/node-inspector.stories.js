import {attr, json} from '@playbook/story';
import './node-inspector.js';
import {inspectorFor} from '../../fixtures/trace.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-node-inspector';

// `extra` fills the named slot below the payloads, for a page's own detail.
const inspector = ({node, view, extra}) =>
  `<${TAG} node="${json(node)}" view="${attr(view)}">${extra ? '<p slot="extra">Reviewer note: retry is queued for the next turn.</p>' : ''}</${TAG}>`;

const LONG_NODE = {
  ...inspectorFor('gsdr'),
  label: 'GSDR AI search tool — a very long execution label that must wrap across the card without horizontal overflow',
  request: JSON.stringify({query: 'x'.repeat(240), top_k: 5, filters: {product: 'any', region: 'a-very-long-region-name'}}),
  sourceId: 'tool:3f9c1a7e0000000000000000000000000000000000000000000000000000b20d'
};

export default {
  title: 'Components/Organisms/Node Inspector',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {node: inspectorFor('gsdr'), view: 'preview'},
  render: inspector
};

export const Default = {args: {node: inspectorFor('gsdr')}};

// A minimal node with no timing, status or payloads: the fields render as "—" or "Not recorded".
export const Empty = {args: {node: {id: 'empty', kind: 'STEP', label: ''}}};

export const LongText = {args: {node: LONG_NODE}};

export const Tool = {args: {node: inspectorFor('t0')}};

export const Llm = {args: {node: inspectorFor('llm')}};

export const Failed = {args: {node: inspectorFor('gsdr')}};

export const Scores = {args: {node: inspectorFor('gsdr'), view: 'scores'}};

export const NoSelection = {args: {node: null}};

export const WithExtra = {args: {node: inspectorFor('t0'), extra: true}};
