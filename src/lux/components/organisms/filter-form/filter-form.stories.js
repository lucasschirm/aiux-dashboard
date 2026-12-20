import {attr, json} from '@playbook/story';
import './filter-form.js';
import {LONG_FIELDS, RECORD_APPLIED, RECORD_DRAFT, RECORD_FIELDS} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-filter-form';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({fields, applied, draft, resultCount, searchField, openSheet}) =>
  `<${TAG}${openSheet ? ' open-sheet' : ''} fields="${json(fields)}" applied="${json(applied)}" draft="${json(draft)}" ${resultCount === null ? '' : ` result-count="${attr(resultCount)}"`} search-field="${attr(searchField)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Filter Form',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    fields: RECORD_FIELDS,
    applied: RECORD_APPLIED,
    draft: null,
    resultCount: 42,
    searchField: 'user',
    openSheet: false
  },
  render
};

export const Default = {};

export const Empty = {
  args: {applied: {}, resultCount: 0, searchField: ''}
};

export const LongText = {
  args: {fields: LONG_FIELDS, applied: {}, resultCount: null, searchField: ''}
};

export const Dirty = {args: {draft: RECORD_DRAFT, resultCount: 7}};

export const Mobile = {args: {draft: null}};

export const OpenSheet = {args: {openSheet: true}};
