import {attr, json} from '@playbook/story';
import './chart-card.js';
import '../trend-chart/trend-chart.js';
import '../data-table/data-table.js';
import {
  OVERVIEW_DATES,
  OVERVIEW_FAILED,
  OVERVIEW_RUNS,
  OVERVIEW_TABLE_COLUMNS,
  OVERVIEW_TABLE_ROWS
} from '../../fixtures/charts.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-chart-card';
const TREND = 'x-2350307-dashboar-dashboard-boilerplate-trend-chart';
const TABLE = 'x-2350307-dashboar-dashboard-boilerplate-data-table';

const LEGEND = [
  {label: 'Agent runs', color: 'var(--dbp-series-1)'},
  {label: 'Technical failures', color: 'var(--dbp-status-critical)'}
];

const trendChild = (args) =>
  `<${TREND} slot="chart" dates="${json(OVERVIEW_DATES)}" series="${json([{label: 'Agent runs', values: OVERVIEW_RUNS, tone: 'series-1', area: true}])}"${args.average ? ' average' : ''} strip="${json({label: 'Fail', values: OVERVIEW_FAILED, tone: 'error', valueLabel: 'Failures'})}" y-max="140" label="${attr(args.label)}"></${TREND}>`;

const tableChild = () =>
  `<${TABLE} slot="table" caption="${attr('Agent runs and failures per day')}" columns="${json(OVERVIEW_TABLE_COLUMNS)}" rows="${json(OVERVIEW_TABLE_ROWS)}"></${TABLE}>`;

// Shows the trend chart (and the table when the view is table) in the card.
const card = (args, children = trendChild(args)) =>
  `<${TAG} heading="${attr(args.heading)}" description="${attr(args.description)}" view="${attr(args.view)}" state="${attr(args.state)}" state-message="${attr(args.stateMessage ?? '')}" legend="${json(args.legend)}">${children}${args.footer ? `<p slot="footer" style="font-size:12px;color:var(--color-text-tertiary)">${args.footer}</p>` : ''}</${TAG}>`;

const base = {
  heading: 'Agent runs per day',
  description: 'Technical failures shown below on their own scale',
  view: 'chart',
  state: 'ready',
  stateMessage: '',
  legend: LEGEND,
  label: 'Agent runs per day',
  average: false,
  footer: ''
};

export default {
  title: 'Components/Organisms/Chart Card',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: base,
  render: (args) => card(args)
};

export const Default = {};

export const ChartView = {
  args: {average: true, footer: 'Dashed line: 28-day average'},
  render: (args) => card(args)
};

export const TableView = {
  args: {view: 'table', legend: [], label: 'Agent runs per day'},
  render: (args) => card(args, `${trendChild(args)}${tableChild()}`)
};

export const Empty = {
  args: {state: 'empty', legend: []},
  render: (args) => card(args, '')
};

export const Loading = {
  args: {state: 'loading', legend: []},
  render: (args) => card(args, '')
};

// A stale region keeps its chart and shows the custom notice instead of the default text.
export const StaleWithMessage = {
  args: {state: 'stale', stateMessage: 'Data is 30 minutes old. The last refresh failed; the chart shows the previous numbers.'}
};

export const Error = {
  args: {state: 'error', legend: []},
  render: (args) => card(args, '')
};

export const EdgeValues = {
  args: {
    heading: 'Edge values',
    description: 'Zero, negative and huge values',
    legend: [],
    label: 'Edge values'
  },
  render: (args) =>
    card(
      args,
      `<${TREND} slot="chart" dates="${json(['2026-12-01', '2026-12-02', '2026-12-03'])}" series="${json([{label: 'Runs', values: [1000000, 0, -5], tone: 'series-1', area: true}])}" label="Edge values"></${TREND}>`
    )
};

export const LongText = {
  args: {
    heading: 'Conversations answered without a follow-up question from the customer this quarter for enterprise accounts',
    description: 'Counts exclude conversations that were handed to a person after the first answer and rejoined later.',
    legend: [{label: 'Answered by the customer-facing support agent without escalation'}],
    label: 'Conversations answered without a follow-up'
  }
};
