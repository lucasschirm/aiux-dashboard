import {attr, json} from '@playbook/story';
import './cascade-select.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-cascade-select';

const cascade = ({levels, tree, value, hint, required, error}) =>
  `<${TAG} levels="${json(levels)}" tree="${json(tree)}" value="${json(value)}" hint="${attr(hint)}"` +
  `${required ? ' required' : ''}${error ? ` error="${attr(error)}"` : ''}></${TAG}>`;

// Admin board TAX: JTBD → intent category → intent sub-category.
const TAX = {
  learn: {Training: ['Course progress', 'Credits'], Certification: ['Exam booking']},
  support: {Cases: ['Case status'], Access: ['Network']}
};

const LEVELS = [
  {name: 'jtbd', label: 'JTBD', placeholder: 'Choose a JTBD'},
  {name: 'category', label: 'Intent category', placeholder: 'Choose a category'},
  {name: 'subcategory', label: 'Intent sub-category', placeholder: 'Choose a sub-category'}
];

export default {
  title: 'Components/Molecules/Cascade Select',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    levels: LEVELS,
    tree: TAX,
    value: [],
    hint: 'Each level is disabled until its parent is chosen; changing a parent clears its children.'
  },
  render: cascade
};

export const Default = {};

export const Partial = {args: {value: ['learn', 'Training']}};

export const Complete = {args: {value: ['learn', 'Training', 'Course progress']}};

// Required: every level is marked and announced as required.
export const Required = {args: {value: ['learn', 'Training'], required: true}};

// Required with the sub-category missing: the error sits on the first empty level.
export const WithError = {
  args: {value: ['learn', 'Training'], required: true, error: 'Intent sub-category is required'}
};

export const Empty = {args: {tree: {}, value: [], hint: ''}};

export const LongText = {
  args: {
    levels: [
      {name: 'jtbd', label: 'Job to be done for the learner across every enrolled programme', placeholder: 'Choose'},
      {name: 'category', label: 'Intent category', placeholder: 'Choose'},
      {name: 'subcategory', label: 'Intent sub-category', placeholder: 'Choose'}
    ],
    tree: {
      'learn-and-certify-across-programmes': {
        'Professional certification and continuing education': ['Credits expiring in the next ninety days for enrolled learners']
      }
    },
    value: ['learn-and-certify-across-programmes', 'Professional certification and continuing education'],
    hint: ''
  }
};
