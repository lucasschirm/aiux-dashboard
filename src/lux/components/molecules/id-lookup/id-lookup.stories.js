import {attr} from '@playbook/story';
import './id-lookup.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-id-lookup';

const lookup = ({label, badge, value, submitLabel}) =>
  `<${TAG} label="${attr(label)}" badge="${attr(badge)}" value="${attr(value)}" submit-label="${attr(submitLabel)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/ID Lookup',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {label: 'Conversation sys_id', badge: 'ID', value: '98354e68fbdd5750959ffda8beefdc1d', submitLabel: ''},
  render: lookup
};

export const Default = {};

export const Empty = {args: {value: ''}};

// No label: the input falls back to the component's own accessible name.
export const NoLabel = {args: {label: ''}};

export const LongText = {
  args: {
    label: 'Conversation or execution sys_id, including a full URL pasted from another tool',
    value: 'https://example.service-now.com/sys_aix_conversation.do?sys_id=98354e68fbdd5750959ffda8beefdc1d&view=execution-tree'
  }
};
