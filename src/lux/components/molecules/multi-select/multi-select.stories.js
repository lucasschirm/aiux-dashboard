import {attr, json} from '@playbook/story';
import './multi-select.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-multi-select';

const picker = ({label, options, value, allLabel, searchable, size}) =>
  `<${TAG} label="${attr(label)}" options="${json(options)}" value="${json(value)}" all-label="${attr(allLabel)}" searchable="${searchable ? 'true' : 'false'}" size="${attr(size)}"></${TAG}>`;

const SOURCES = [
  {value: 'now-learning', label: 'Now Learning', count: 2},
  {value: 'customer-service', label: 'Customer Service', count: 1},
  {value: 'billing', label: 'Billing', count: 2},
  {value: 'marketing', label: 'Marketing', count: 1},
  {value: 'instance-ops', label: 'Instance Ops', count: 1},
  {value: 'itsm', label: 'ITSM', count: 1}
];

export default {
  title: 'Components/Molecules/Multi Select',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Source system',
    options: SOURCES,
    value: [],
    allLabel: '',
    searchable: true,
    size: 'md'
  },
  render: picker
};

export const Default = {};

export const Selected = {args: {value: ['now-learning', 'billing']}};

// The popover opens when the story loads, so screenshots show the open list.
export const Open = {
  args: {value: ['billing']},
  play: async ({canvasElement}) => {
    const host = canvasElement.querySelector(TAG);
    await host.updateComplete;
    host.renderRoot.querySelector('.ms-trigger').click();
  }
};

export const NoSearch = {args: {searchable: false, value: ['itsm']}};

export const Empty = {args: {options: [], label: 'Source system'}};

export const LongText = {
  args: {
    label: 'Conversation source systems contributing to the escalation queue for regulated disputes',
    value: ['eu-regulated', 'legal-escalation'],
    options: [
      {value: 'eu-regulated', label: 'EU regulated customer data disputes and escalations', count: 14},
      {value: 'legal-escalation', label: 'Legal and compliance escalation workflow', count: 3},
      {value: 'ops', label: 'Operations', count: 1}
    ]
  }
};
