import {attr, json} from '@playbook/story';
import './quick-filters.js';
import {QUICK_LONG_OPTIONS, QUICK_OPTIONS, SOURCE_OPTIONS} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-quick-filters';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({options, value, multiple, label, shownText, total}) =>
  `<${TAG}${multiple ? ' multiple' : ''} options="${json(options)}" value="${multiple ? json(value) : attr(value)}" label="${attr(label)}" shown-text="${attr(shownText)}"${total === null ? '' : ` total="${attr(total)}"`}></${TAG}>`;

export default {
  title: 'Components/Organisms/Quick Filters',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {options: QUICK_OPTIONS, value: 'all', multiple: false, label: 'Show', shownText: '', total: null},
  render
};

export const Default = {};

export const Empty = {args: {options: [], value: '', label: 'Show'}};

export const LongText = {args: {options: QUICK_LONG_OPTIONS, value: 'a', label: 'Segment', shownText: '1', total: 12345}};

export const Multiple = {args: {options: SOURCE_OPTIONS, value: ['billing'], multiple: true, label: 'Source system', shownText: '', total: null}};

export const WithCounts = {args: {options: QUICK_OPTIONS, value: 'faulted', label: 'Show', shownText: '44', total: 1240}};
