import {attr, json} from '@playbook/story';
import './filter-bar.js';
import {BAR_SELECTS, LONG_SELECTS} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-filter-bar';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({range, presets, selects, compare, compareLabel, status, refreshLabel, appliedCount}) =>
  `<${TAG}${compare ? ' compare' : ''} range="${json(range)}" presets="${json(presets)}" selects="${json(selects)}" compare-label="${attr(compareLabel)}" status="${attr(status)}" refresh-label="${attr(refreshLabel)}" applied-count="${attr(appliedCount)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Filter Bar',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    range: {start: '2026-11-21', end: '2026-12-18', dynamicTimeRange: '28d'},
    presets: [],
    selects: BAR_SELECTS,
    compare: null,
    compareLabel: 'Compare to previous period',
    status: 'Showing Nov 21 – Dec 18 · all agents',
    refreshLabel: 'Refresh',
    appliedCount: 1
  },
  render
};

export const Default = {};

export const Empty = {
  args: {range: {start: '', end: '', dynamicTimeRange: ''}, selects: [], status: '', refreshLabel: '', appliedCount: 0}
};

export const LongText = {
  args: {selects: LONG_SELECTS, status: 'Showing the escalation queue for billing and entitlements questions from enterprise customers across all regions'}
};

export const WithCompare = {args: {compare: true}};

export const Mobile = {args: {compare: true, appliedCount: 2}};
