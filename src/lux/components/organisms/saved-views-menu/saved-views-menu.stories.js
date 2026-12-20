import {attr, json} from '@playbook/story';
import './saved-views-menu.js';
import {VIEWS, VIEWS_LONG} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-saved-views-menu';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({views, value, label, saveLabel, open}) =>
  `<${TAG}${open ? ' open' : ''} views="${json(views)}" value="${attr(value)}" label="${attr(label)}" save-label="${attr(saveLabel)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Saved Views Menu',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {views: VIEWS, value: 'faulted', label: 'View', saveLabel: '', open: false},
  render
};

export const Default = {};

export const Custom = {args: {value: ''}};

export const Open = {args: {open: true}};

export const Empty = {args: {views: [], value: '', label: 'View'}};

export const LongText = {args: {views: VIEWS_LONG, value: 'long'}};
