import {attr} from '@playbook/story';
import './search-field.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-search-field';

const search = ({label, labelHidden, value, placeholder, debounce, maxlength, size}) =>
  `<${TAG} label="${attr(label)}"${labelHidden ? ' label-hidden' : ''} value="${attr(value)}" placeholder="${attr(placeholder)}" debounce="${attr(debounce)}" maxlength="${attr(maxlength)}" size="${attr(size)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/Search Field',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Search agents',
    labelHidden: true,
    value: '',
    placeholder: 'Search agents',
    debounce: 0,
    maxlength: 200,
    size: 'sm'
  },
  render: search
};

export const Default = {};

export const Empty = {args: {label: 'Search messages', placeholder: 'Filter messages…'}};

export const WithValue = {args: {label: 'Search tools', value: 'timeout', placeholder: 'Search tools or errors'}};

export const LongText = {
  args: {
    label: 'Search conversations and records by sys_id, agent name, user email address or free text',
    value:
      'customer escalation about the delayed refund for order 4481 raised by the premium support team in March',
    placeholder: 'Search user or agent'
  }
};
