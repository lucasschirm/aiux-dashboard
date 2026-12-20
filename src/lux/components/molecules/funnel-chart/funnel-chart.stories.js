import {attr, json} from '@playbook/story';
import './funnel-chart.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-funnel-chart';

const funnel = ({steps, format, layout, colorMode, barSize, showDrop, label}) =>
  `<${TAG} steps="${json(steps)}" format="${attr(format)}" layout="${attr(layout)}" color-mode="${attr(colorMode)}" bar-size="${attr(barSize)}"${showDrop ? ' show-drop' : ''} label="${attr(label)}"></${TAG}>`;

const SIGNALS = [
  {label: 'Received', value: 40420},
  {label: 'Shown', value: 31988},
  {label: 'Engaged', value: 5806},
  {label: 'Completed after engaging', value: 3342}
];

export default {
  title: 'Components/Molecules/Funnel Chart',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {steps: SIGNALS, format: 'integer', layout: 'stacked', colorMode: 'sequential', barSize: 'md', showDrop: false, label: 'Signal funnel'},
  render: funnel
};

export const Default = {};

export const Empty = {args: {steps: [], label: 'Signal funnel'}};

export const EdgeValues = {
  args: {
    steps: [
      {label: 'Huge', value: 1000000},
      {label: 'Zero', value: 0},
      {label: 'Negative', value: -5}
    ],
    label: 'Edge values'
  }
};

export const LongText = {
  args: {
    steps: [
      {label: 'Questions about the refund policy for annual enterprise subscriptions', value: 40420},
      {label: 'Questions about invoices issued in a currency other than the account currency', value: 31988},
      {label: 'Answered without a follow-up question from the customer', value: 5806}
    ],
    label: 'Refund funnel for enterprise accounts this quarter'
  }
};

export const Grid = {args: {layout: 'grid', label: 'Signal funnel'}};

export const Single = {
  args: {
    steps: [
      {label: 'Topic recorded', value: 35},
      {label: 'Action offered', value: 31},
      {label: 'Action clicked', value: 22}
    ],
    colorMode: 'single',
    label: 'Watchlist funnel'
  }
};

export const WithDrop = {
  args: {
    steps: [
      {label: 'Topic recorded', value: 35},
      {label: 'Action offered', value: 31},
      {label: 'Action clicked', value: 22},
      {label: 'Change applied', value: 20}
    ],
    showDrop: true,
    label: 'Watchlist funnel'
  }
};
