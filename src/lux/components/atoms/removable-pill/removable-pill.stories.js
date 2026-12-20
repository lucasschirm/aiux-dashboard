import {attr} from '@playbook/story';
import './removable-pill.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-removable-pill';

const pill = ({label, value, locked}) =>
  `<${TAG} label="${attr(label)}" value="${attr(value)}"${locked ? ' locked' : ''}></${TAG}>`;

export default {
  title: 'Components/Atoms/Removable Pill',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {label: 'State: Open', value: 'state', locked: false},
  render: pill
};

export const Default = {};

export const LongText = {
  args: {
    label: 'Assignment group: Enterprise Service Desk Tier 2 escalations for priority-one incidents',
    value: 'assignment_group'
  }
};

export const Locked = {args: {label: 'Scope: Global', value: 'scope', locked: true}};
