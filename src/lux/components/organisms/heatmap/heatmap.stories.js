import {attr, json} from '@playbook/story';
import './heatmap.js';
import {HEATMAP_COLUMNS, HEATMAP_ROWS, HEATMAP_VALUES} from '../../fixtures/charts.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-heatmap';

const heatmap = ({rows, columns, values, label, legendLow, legendHigh}) =>
  `<${TAG} rows="${json(rows)}" columns="${json(columns)}" values="${json(values)}" label="${attr(label)}" legend-low="${attr(legendLow)}" legend-high="${attr(legendHigh)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Heatmap',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    rows: ['Mon', 'Tue', 'Wed'],
    columns: ['00', '06', '12', '18'],
    values: [
      [4, 9, 20, 14],
      [0, 12, 26, 8],
      [2, 6, 11, 3]
    ],
    label: 'Activity by hour',
    legendLow: '',
    legendHigh: ''
  },
  render: heatmap
};

export const Default = {};

export const Week = {
  args: {rows: HEATMAP_ROWS, columns: HEATMAP_COLUMNS, values: HEATMAP_VALUES, label: 'Activity by hour'}
};

export const Empty = {args: {rows: [], columns: [], values: [], label: 'Activity by hour'}};

export const EdgeValues = {
  args: {
    rows: ['Zero', 'Negative', 'Huge'],
    columns: ['A', 'B'],
    values: [
      [0, 0],
      [-3, null],
      [1000000, 250000]
    ],
    label: 'Edge values'
  }
};

export const LongText = {
  args: {
    rows: ['Questions about the refund policy for annual enterprise subscriptions', 'Invoices in another currency'],
    columns: ['Morning', 'Afternoon', 'Evening'],
    values: [
      [5, 12, 9],
      [3, 4, 1]
    ],
    label: 'Activity for enterprise accounts by part of the day',
    legendLow: 'Few runs',
    legendHigh: 'Many runs'
  }
};
