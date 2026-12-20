import {attr} from '@playbook/story';
import './text-field.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-text-field';

const field = ({label, name, value, type, multiline, rows, required, placeholder, hint, error, disabled, mono, size}) =>
  `<${TAG} label="${attr(label)}" name="${attr(name)}" value="${attr(value)}" type="${attr(type)}"${multiline ? ' multiline' : ''} rows="${attr(rows)}"${required ? ' required' : ''} placeholder="${attr(placeholder)}" hint="${attr(hint)}" error="${attr(error)}"${disabled ? ' disabled' : ''}${mono ? ' mono' : ''} size="${attr(size)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/Text Field',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Short description',
    name: 'short_description',
    value: 'SSO sign-in fails after the password reset',
    type: 'text',
    multiline: false,
    rows: 3,
    required: false,
    placeholder: '',
    hint: '',
    error: '',
    disabled: false,
    mono: false,
    size: 'md'
  },
  render: field
};

export const Default = {};

export const Empty = {args: {label: 'Source system', name: 'source', value: '', placeholder: 'Name of the source system'}};

export const LongText = {
  args: {
    label: 'Short description of the widget as shown to people on the dashboard home page and in the admin list',
    value:
      'Shows the number of open conversations that were escalated to a human agent in the last thirty days, grouped by the product area that raised the escalation',
    hint: 'Keep it under two lines so the card title does not wrap twice in the dashboard grid.'
  }
};

export const Required = {args: {label: 'Title', name: 'title', value: '', placeholder: 'What the card tells the user', required: true}};

export const WithError = {
  args: {
    label: 'Title',
    name: 'title',
    value: 'Escalation rate by product area and channel across every region in the enterprise',
    error: 'Shorten the title to 80 characters or fewer. It is now 88.',
    required: true
  }
};

export const WithHint = {
  args: {label: 'Endpoint URL', name: 'endpoint', type: 'url', value: 'https://example.com/v2/conversations', hint: 'Must be an absolute https URL.'}
};

export const Disabled = {args: {label: 'Record ID', name: 'record_id', value: 'INC0012345', disabled: true, mono: true}};

export const Multiline = {
  args: {
    label: 'Work notes',
    name: 'work_notes',
    value: 'Checked the trace with the agent team.\nRoot cause is the stale cache entry.',
    multiline: true,
    rows: 4
  }
};

export const Mono = {args: {label: 'Eligibility', name: 'eligibility', value: '["sys_id_1", "sys_id_2"]', mono: true}};
