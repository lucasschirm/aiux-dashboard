import {attr, json} from '@playbook/story';
import './condition-builder.js';
import {
  CONDITION_APPLIED,
  CONDITION_EDGE_APPLIED,
  CONDITION_ERROR_APPLIED,
  CONDITION_FIELDS,
  CONDITION_LONG_APPLIED,
  CONDITION_LONG_FIELDS,
  CONDITION_MAX_APPLIED,
  CONDITION_MOBILE_APPLIED
} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-condition-builder';

// Attributes map one-to-one to the component's properties; operators keep the default map.
const render = ({fields, applied, max}) =>
  `<${TAG} fields="${json(fields)}" applied="${json(applied)}" max="${attr(max)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Condition Builder',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {fields: CONDITION_FIELDS, applied: CONDITION_APPLIED, max: 12},
  render
};

export const Default = {};

export const Empty = {args: {applied: []}};

export const LongText = {args: {fields: CONDITION_LONG_FIELDS, applied: CONDITION_LONG_APPLIED}};

export const EdgeValues = {args: {applied: CONDITION_EDGE_APPLIED}};

export const WithErrors = {args: {applied: CONDITION_ERROR_APPLIED}};

export const AtMax = {args: {applied: CONDITION_MAX_APPLIED}};

export const Mobile = {args: {applied: CONDITION_MOBILE_APPLIED}};
