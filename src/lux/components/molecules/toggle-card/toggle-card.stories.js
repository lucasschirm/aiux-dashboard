import {attr} from '@playbook/story';
import './toggle-card.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-toggle-card';

const card = (a) =>
  `<${TAG} label="${attr(a.label)}" count="${attr(a.count ?? '')}" format="${attr(a.format)}" tone="${attr(a.tone)}" eyebrow="${attr(a.eyebrow)}" unit="${attr(a.unit)}" value="${attr(a.value)}"${a.pressed ? ' pressed' : ''}></${TAG}>`;

const base = {
  label: 'Error',
  count: 412,
  format: 'integer',
  tone: 'error',
  eyebrow: '',
  unit: '',
  value: 'error',
  pressed: false
};

export default {
  title: 'Components/Molecules/Toggle Card',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: base,
  render: card
};

export const Level = {};

export const Pressed = {args: {pressed: true}};

export const Topic = {
  args: {
    label: 'Billing',
    eyebrow: 'Topic 1',
    tone: '',
    count: 412,
    unit: 'conversations',
    value: 'billing',
    pressed: false
  }
};

export const EdgeValues = {args: {label: 'Timeouts', count: 0, tone: 'warning', value: 'timeout'}};

export const LongText = {
  args: {
    label: 'Authentication and identity provider synchronisation failures across every tenant',
    unit: 'Counted across the last hundred thousand records in the selected cohort',
    count: 1234567,
    format: 'compact',
    value: 'auth'
  }
};
