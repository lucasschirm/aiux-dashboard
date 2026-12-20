import {attr, json} from '@playbook/story';
import './status-tracker.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-tracker';

const tracker = ({segments, label, valueText, caption}) =>
  `<${TAG} segments="${json(segments)}" label="${attr(label)}" value-text="${attr(valueText)}" caption="${attr(caption)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Status Tracker',
  parameters: {aiux: {mocks: []}},
  args: {
    segments: [
      {tone: 'success', title: 'Run 1 passed'},
      {tone: 'success', title: 'Run 2 passed'},
      {tone: 'warning', title: 'Run 3 delayed'},
      {tone: 'error', title: 'Run 4 failed'},
      {tone: 'success', title: 'Run 5 passed'},
      {tone: 'success', title: 'Run 6 passed'},
      {tone: 'success', title: 'Run 7 passed'}
    ],
    label: 'Last 7 runs',
    valueText: '5 of 7 passed',
    caption: '5 passed · 1 delayed · 1 failed'
  },
  render: tracker
};

export const Default = {};

export const EdgeValues = {
  args: {
    segments: [{tone: 'critical', title: 'Only run, critical'}],
    label: 'One run',
    valueText: '1 of 1 failed',
    caption: '1 failed'
  }
};

export const LongText = {
  args: {
    segments: [
      {tone: 'serious', title: 'Nightly reconciliation of the regional billing ledger completed with warnings'},
      {tone: 'success', title: 'Morning import of customer records completed'}
    ],
    label: 'Regional billing reconciliation and customer record import across every time zone',
    valueText: '1 of 2 completed without warnings',
    caption: '1 passed · 1 with warnings'
  }
};
