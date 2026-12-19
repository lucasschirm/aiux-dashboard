import {attr, json} from '@playbook/story';
import './chart-legend.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-chart-legend';

const legend = ({items, layout, label}) =>
  `<${TAG} items="${json(items)}" layout="${attr(layout)}" label="${attr(label)}"></${TAG}>`;

const AGENTS = [
  {label: 'CX Agent', valueText: '1,129'},
  {label: 'Retriever', valueText: '693'},
  {label: 'Other', valueText: '214'}
];

export default {
  title: 'Components/Molecules/Chart Legend',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {items: AGENTS, layout: 'inline', label: 'Runs by agent'},
  render: legend
};

export const Default = {};

export const Empty = {args: {items: [], label: 'Runs by agent'}};

export const EdgeValues = {
  args: {
    items: [
      {label: 'Huge', valueText: '1,000,000'},
      {label: 'Negative', valueText: '−5'},
      {label: 'Zero', valueText: '0'}
    ],
    label: 'Edge values'
  }
};

export const LongText = {
  args: {
    items: [
      {label: 'Questions about the refund policy for annual enterprise subscriptions', valueText: '1,129'},
      {label: 'Questions about invoices issued in a currency other than the account currency', valueText: '693'},
      {label: 'Other', valueText: '214'}
    ],
    label: 'Top topics of billing questions in the enterprise support queue this quarter'
  }
};

export const Grid = {
  args: {
    items: [
      {label: 'Similar issue', valueText: '40%'},
      {label: 'Knowledge', valueText: '33%'},
      {label: 'Additional', valueText: '24%'},
      {label: 'No answer', valueText: '2%', color: 'var(--color-border-default)'}
    ],
    layout: 'grid',
    label: 'Answer sources'
  }
};

export const Table = {
  args: {
    items: [
      {label: 'Large model', valueText: '$121.40'},
      {label: 'Small model', valueText: '$48.10'},
      {label: 'Embedding model', valueText: '$14.70'}
    ],
    layout: 'table',
    label: 'Model cost'
  }
};

export const Dashed = {
  args: {
    items: [
      {label: 'Runs'},
      {label: 'Forecast', dashed: true},
      {label: 'Failures', color: 'var(--dbp-status-critical)'}
    ],
    label: 'Runs and forecast'
  }
};
