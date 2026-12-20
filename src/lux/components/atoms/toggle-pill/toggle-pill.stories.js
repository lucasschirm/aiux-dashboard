import {attr} from '@playbook/story';
import './toggle-pill.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-toggle-pill';

const pill = ({label, count, pressed, value, roleMode}) =>
  `<${TAG} label="${attr(label)}"${count === null || count === undefined ? '' : ` count="${attr(count)}"`}${pressed ? ' pressed' : ''} value="${attr(value)}" role-mode="${attr(roleMode)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Toggle Pill',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {label: 'All', count: null, pressed: false, value: 'all', roleMode: 'toggle'},
  render: pill
};

export const Default = {};

export const States = {args: {label: 'Mine', value: 'mine', pressed: true}};

export const WithCount = {args: {label: 'Faulted', count: 44, value: 'faulted', pressed: true}};

export const Radio = {
  args: {label: 'Handoff', count: 23, value: 'handoff', pressed: true, roleMode: 'radio'}
};

export const LongText = {
  args: {
    label: 'Assigned to my team and waiting on a response from an external vendor queue',
    count: 1240,
    value: 'long'
  }
};
