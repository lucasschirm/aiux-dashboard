import {attr} from '@playbook/story';
import './delta-indicator.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-delta-indicator';

// A null value is omitted from the markup: Lit's Number converter reads "" as 0.
const delta = ({value, format, valueText, direction, sentiment, comparison}) =>
  `<${TAG}${value === null ? '' : ` value="${attr(value)}"`} format="${attr(format)}" value-text="${attr(valueText)}" direction="${attr(direction)}" sentiment="${attr(sentiment)}" comparison="${attr(comparison)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Delta Indicator',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    value: 0.084,
    format: 'percent',
    valueText: '',
    direction: 'up',
    sentiment: 'good',
    comparison: 'Compared with the previous 28 days'
  },
  render: delta
};

export const Default = {};

export const Down = {args: {value: -0.126, direction: 'down', sentiment: 'bad'}};

export const DownGood = {args: {value: -0.042, direction: 'down', sentiment: 'good', comparison: 'Compared with the previous 7 days'}};

export const Flat = {args: {value: 0, direction: 'flat', sentiment: 'neutral'}};

export const EdgeValues = {args: {value: 10000000, format: 'integer', direction: 'up', sentiment: 'good'}};

export const LongText = {
  args: {
    value: null,
    valueText: 'Up 12.6% compared with the previous period, excluding the scheduled maintenance window on 14 December',
    direction: 'up',
    sentiment: 'good',
    comparison: 'Compared with the previous 28 days, excluding maintenance'
  }
};
