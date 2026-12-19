import {attr} from '@playbook/story';
import './score-ring.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-score-ring';

const ring = ({value, size, tone, label, caption}) =>
  `<${TAG} value="${attr(value)}" size="${attr(size)}" tone="${attr(tone)}" label="${attr(label)}" caption="${attr(caption)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Score Ring',
  parameters: {aiux: {mocks: []}},
  args: {value: 82, size: 'lg', tone: 'good', label: '', caption: 'Health score'},
  render: ring
};

export const Default = {};

export const Small = {args: {size: 'sm', caption: 'Health'}};

export const Warning = {args: {value: 54, tone: 'warning', caption: 'Needs attention'}};

// A non-numeric value takes the same path as a missing score: the ring is
// empty and the centre shows an em dash.
export const Empty = {args: {value: 'NaN', caption: 'No score yet'}};

export const EdgeValues = {args: {value: 150, caption: 'Above the 0 to 100 range'}};

export const LongText = {
  args: {
    label: 'Weighted health score for the EMEA support queue across all priority levels this quarter',
    caption: 'Weighted from four signals, EMEA support queue, this quarter'
  }
};
