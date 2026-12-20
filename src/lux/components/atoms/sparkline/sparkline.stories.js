import {attr, json} from '@playbook/story';
import './sparkline.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-sparkline';

// The visible caption gives every story visible text (the smoke test requires it).
const sparkline = ({values, tone, area, label, caption}) =>
  `<${TAG} values="${json(values)}" tone="${attr(tone)}"${area ? ' area' : ''} label="${attr(label)}" caption="${attr(caption)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Sparkline',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    values: [3, 5, 4, 7, 6, 9, 8, 11],
    tone: 'series-1',
    area: false,
    label: 'Agent runs, 28 days',
    caption: 'Agent runs'
  },
  render: sparkline
};

export const Default = {};

export const Area = {args: {area: true, tone: 'series-2', caption: 'Errors, 28 days'}};

export const Decorative = {args: {label: '', caption: 'Trend shown in the table below'}};

export const EdgeValues = {
  args: {values: [-5, 0, 1000000, 1000000, 0.5], area: true, caption: 'Negative, zero and huge values'}
};

export const LongText = {
  args: {
    label: 'Mean time to resolve incidents raised by customers in the EMEA region over the last twelve months',
    caption: 'Mean time to resolve, EMEA, last twelve months across every priority level'
  }
};
