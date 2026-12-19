import {attr} from '@playbook/story';
import './kind-chip.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-kind-chip';

const chip = ({kind, label}) => `<${TAG} kind="${attr(kind)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Kind Chip',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {kind: 'STEP', label: ''},
  render: chip
};

export const Default = {};

export const Plan = {args: {kind: 'PLAN'}};

export const Run = {args: {kind: 'RUN'}};

export const Tool = {args: {kind: 'TOOL'}};

export const Llm = {args: {kind: 'LLM'}};

export const Group = {args: {kind: 'GROUP'}};

export const LongText = {
  args: {
    kind: 'TOOL',
    label: 'GSDR AI search tool for knowledge articles across every connected catalogue and archive'
  }
};
