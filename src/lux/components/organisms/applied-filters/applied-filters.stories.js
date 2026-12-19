import {attr, json} from '@playbook/story';
import './applied-filters.js';
import {APPLIED, APPLIED_LOCKED, APPLIED_LONG} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-applied-filters';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({filters, label, emptyText}) =>
  `<${TAG} filters="${json(filters)}" label="${attr(label)}" empty-text="${attr(emptyText)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Applied Filters',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {filters: APPLIED, label: '', emptyText: ''},
  render
};

export const Default = {};

export const Empty = {args: {filters: [], emptyText: 'No filters applied'}};

export const LongText = {args: {filters: APPLIED_LONG}};

export const WithLocked = {args: {filters: APPLIED_LOCKED}};
