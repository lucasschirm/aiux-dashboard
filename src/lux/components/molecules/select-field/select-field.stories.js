import {attr, json} from '@playbook/story';
import './select-field.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-select-field';

const select = ({label, name, value, options, placeholder, required, hint, error, info, disabled, size}) =>
  `<${TAG} label="${attr(label)}" name="${attr(name)}" value="${attr(value)}" options="${json(options)}" placeholder="${attr(placeholder)}"${required ? ' required' : ''} hint="${attr(hint)}" error="${attr(error)}" info="${attr(info)}"${disabled ? ' disabled' : ''} size="${attr(size)}"></${TAG}>`;

const PERIODS = [
  {value: '7', label: 'Last 7 days'},
  {value: '28', label: 'Last 28 days'},
  {value: '90', label: 'Last 90 days'},
  {value: 'quarter', label: 'This quarter'}
];

export default {
  title: 'Components/Molecules/Select Field',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Date range',
    name: 'period',
    value: '28',
    options: PERIODS,
    placeholder: '',
    required: false,
    hint: '',
    error: '',
    info: '',
    disabled: false,
    size: 'md'
  },
  render: select
};

export const Default = {};

export const Empty = {
  args: {label: 'Source system', name: 'source', value: '', options: [], placeholder: 'Select a value…'}
};

export const LongText = {
  args: {
    label: 'Escalation path used when the first-line agent cannot resolve the conversation',
    value: 'legal',
    options: [
      {value: 'legal', label: 'Legal and compliance review for regulated customer data disputes'},
      {value: 'ops', label: 'Operations'}
    ]
  }
};

export const Required = {
  args: {label: 'Type', name: 'type', value: '', placeholder: 'Select a type', required: true, options: [{value: 'action', label: 'Action'}, {value: 'awareness', label: 'Awareness'}]}
};

export const WithError = {
  args: {
    label: 'Priority',
    name: 'priority',
    value: '',
    placeholder: 'Select a priority',
    required: true,
    options: [{value: 'p1', label: 'P1'}, {value: 'p2', label: 'P2'}],
    error: 'Choose a priority before saving the widget.'
  }
};

export const WithHint = {
  args: {hint: 'Applies to every card on this page.', label: 'Date range'}
};

export const Disabled = {
  args: {label: 'Intent sub-category', name: 'sub', value: 'learn', disabled: true, options: [{value: 'learn', label: 'Learn and certify'}]}
};

export const WithInfo = {
  args: {
    label: 'Resolution rate',
    name: 'metric',
    value: '28',
    info: 'Resolved conversations divided by all answered conversations in the selected period. Conversations without an answer are excluded.'
  }
};
