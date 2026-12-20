import {attr} from '@playbook/story';
import './status-dot.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-dot';

const dot = ({tone, label}) => `<${TAG} tone="${attr(tone)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Status Dot',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {tone: 'success', label: 'Healthy'},
  render: dot
};

export const Default = {};

export const Warning = {args: {tone: 'warning', label: 'Delayed'}};

export const Error = {args: {tone: 'error', label: 'Failed'}};

export const Info = {args: {tone: 'info', label: 'Preview'}};

export const Neutral = {args: {tone: 'neutral', label: 'Not started'}};

export const LongText = {
  args: {
    tone: 'warning',
    label:
      'Analytics snapshot is more than ten minutes behind; the previous numbers stay visible until the next refresh completes'
  }
};
