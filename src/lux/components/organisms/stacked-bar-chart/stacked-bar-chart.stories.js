import {attr, json} from '@playbook/story';
import './stacked-bar-chart.js';
import {STACKED_CATEGORIES, STACKED_SERIES} from '../../fixtures/charts.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-stacked-bar-chart';

const stacked = ({categories, series, height, label}) =>
  `<${TAG} categories="${json(categories)}" series="${json(series)}" height="${attr(height)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Stacked Bar Chart',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {categories: STACKED_CATEGORIES, series: STACKED_SERIES.slice(0, 2), height: 150, label: 'Runs by agent'},
  render: stacked
};

export const Default = {};

export const Empty = {args: {categories: [], series: [], label: 'Runs by agent'}};

export const EdgeValues = {
  args: {
    categories: ['Zero', 'Negative', 'Huge'],
    series: [
      {label: 'Zero', values: [0, 0, 0], tone: 'series-1'},
      {label: 'Negative', values: [-4, -1, -9], tone: 'series-2'},
      {label: 'Huge', values: [0, 1000000, 250000], tone: 'series-3'}
    ],
    label: 'Edge values'
  }
};

export const LongText = {
  args: {
    categories: ['Questions about the refund policy for annual enterprise subscriptions', 'Invoices issued in another currency', 'Escalated after the first answer'],
    series: [
      {label: 'Answered by the customer-facing support agent without escalation', values: [30, 22, 12], tone: 'series-1'},
      {label: 'Answered by the retrieval assistant with a cited article', values: [14, 18, 9], tone: 'series-2'}
    ],
    label: 'Runs by agent for enterprise accounts this quarter'
  }
};

export const ThreeSeries = {args: {series: STACKED_SERIES}};
