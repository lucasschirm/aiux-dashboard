import {attr} from '@playbook/story';
import './id-lookup.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-id-lookup';

const lookup = ({label, badge, value, submitLabel, error}) =>
  `<${TAG} label="${attr(label)}" badge="${attr(badge)}" value="${attr(value)}" submit-label="${attr(submitLabel)}" error="${attr(error)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/ID Lookup',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Conversation sys_id',
    badge: 'ID',
    value: '98354e68fbdd5750959ffda8beefdc1d',
    submitLabel: '',
    error: ''
  },
  render: lookup
};

// The lookup found nothing: the input is invalid and the message is its inline error.
export const WithError = {
  args: {error: 'No conversation matches nope-123. Check the ID and try again.', value: 'nope-123'}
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
