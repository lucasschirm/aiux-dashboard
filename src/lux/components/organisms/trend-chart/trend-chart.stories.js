import {attr, json} from '@playbook/story';
import './trend-chart.js';
import {OVERVIEW_CONVERSIONS, OVERVIEW_DATES, OVERVIEW_FAILED, OVERVIEW_RUNS} from '../../fixtures/charts.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-trend-chart';

const trend = ({dates, series, average, strip, format, yTicks, xLabelCount, yMax, label}) =>
  `<${TAG} dates="${json(dates)}" series="${json(series)}"${average ? ' average' : ''} strip="${json(strip)}" format="${attr(format)}" y-ticks="${attr(yTicks)}" x-label-count="${attr(xLabelCount)}"${yMax ? ` y-max="${attr(yMax)}"` : ''} label="${attr(label)}"></${TAG}>`;

const RUNS = {label: 'Agent runs', values: OVERVIEW_RUNS, tone: 'series-1', area: true};
const FAILURES = {label: 'Fail', values: OVERVIEW_FAILED, tone: 'error', valueLabel: 'Failures'};

export default {
  title: 'Components/Organisms/Trend Chart',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    dates: OVERVIEW_DATES,
    series: [RUNS],
    average: false,
    strip: null,
    format: 'integer',
    yTicks: 4,
    xLabelCount: 5,
    // Overview board axis: 0, 35, 70, 105, 140.
    yMax: 140,
    label: 'Agent runs per day'
  },
  render: trend
};

export const Default = {};

export const Empty = {args: {dates: [], series: [], label: 'Agent runs per day'}};

export const EdgeValues = {
  args: {
    yMax: null,
    dates: ['2026-12-01', '2026-12-02', '2026-12-03'],
    series: [{label: 'Huge, zero and negative', values: [1000000, 0, -5], tone: 'series-1', area: true}],
    label: 'Edge values'
  }
};

export const LongText = {
  args: {
    series: [
      {
        label: 'Conversations answered without a follow-up question from the customer in the same session',
        values: OVERVIEW_RUNS,
        tone: 'series-1'
      }
    ],
    strip: {...FAILURES, label: 'Conversations that were escalated to a human agent after the first answer'},
    label: 'Conversations answered without a follow-up question this quarter for enterprise accounts'
  }
};

export const WithStrip = {args: {series: [RUNS], strip: FAILURES}};

export const WithAverage = {args: {series: [RUNS], strip: FAILURES, average: true}};

export const MultiSeries = {
  args: {
    series: [
      RUNS,
      {label: 'Conversion rate', values: OVERVIEW_CONVERSIONS, tone: 'series-2'}
    ],
    strip: FAILURES,
    format: 'integer'
  }
};

// The overview page's strip label, which is longer than the 4.5rem label column: it wraps, not truncates.
export const TechnicalFailures = {
  args: {
    series: [RUNS],
    strip: {...FAILURES, label: 'Technical failures', valueLabel: 'Technical failures'},
    average: true
  }
};
