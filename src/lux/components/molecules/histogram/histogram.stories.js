import {attr, json} from '@playbook/story';
import './histogram.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-histogram';

const histogram = ({bins, format, height, tone, label, caption}) =>
  `<${TAG} bins="${json(bins)}" format="${attr(format)}" height="${attr(height)}" tone="${attr(tone)}" label="${attr(label)}" caption="${attr(caption)}"></${TAG}>`;

const RANKS = [
  {label: '1', value: 0.31},
  {label: '2', value: 0.22},
  {label: '3', value: 0.14},
  {label: '4', value: 0.1},
  {label: '5', value: 0.08},
  {label: '6', value: 0.05},
  {label: '7', value: 0.04},
  {label: '8', value: 0.03},
  {label: '9', value: 0.02},
  {label: '10+', value: 0.01}
];

export default {
  title: 'Components/Molecules/Histogram',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {bins: RANKS, format: 'percent', height: 96, tone: 'series-1', label: 'Rank when shown', caption: 'Average rank 3.2'},
  render: histogram
};

export const Default = {};

export const Empty = {args: {bins: [], label: 'Rank when shown', caption: ''}};

export const EdgeValues = {
  args: {
    bins: [
      {label: 'Huge', value: 1000000},
      {label: 'Zero', value: 0},
      {label: 'Negative', value: -5}
    ],
    format: 'integer',
    label: 'Edge values',
    caption: 'Huge value, zero and a negative count'
  }
};

export const LongText = {
  args: {
    bins: [
      {label: 'Questions about the refund policy', value: 0.31},
      {label: 'Questions about invoices in another currency', value: 0.22},
      {label: 'Other', value: 0.14}
    ],
    label: 'Topics of billing questions in the enterprise queue this quarter',
    caption: 'Share of billing questions, enterprise queue'
  }
};

export const AllZero = {
  args: {
    bins: RANKS.map((bin) => ({...bin, value: 0})),
    label: 'Rank when shown',
    caption: 'No impressions in this period'
  }
};
