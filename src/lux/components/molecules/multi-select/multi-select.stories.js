import {attr, json} from '@playbook/story';
import './multi-select.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-multi-select';

const picker = ({label, options, value, allLabel, size}) =>
  `<${TAG} label="${attr(label)}" options="${json(options)}" value="${json(value)}" all-label="${attr(allLabel)}" size="${attr(size)}"></${TAG}>`;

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
    size: 'md'
  },
  render: picker
};

export const Default = {};

export const Selected = {args: {value: ['now-learning', 'billing']}};

const hostOf = async (canvasElement) => {
  const host = canvasElement.querySelector(TAG);
  await host.updateComplete;
  return host;
};

export const MoreSelected = {args: {value: ['now-learning', 'billing', 'customer-service', 'itsm']}};

export const Expanded = {
  args: MoreSelected.args,
  play: async ({canvasElement}) => {
    const host = await hostOf(canvasElement);
    host.renderRoot.querySelector('.ms-more')?.click();
    await host.updateComplete;
  }
};

// Opens the list (or the sheet on small screens) when the story loads, so screenshots show it.
const open = async ({canvasElement}) => {
  const host = await hostOf(canvasElement);
  const trigger = host.renderRoot.querySelector('.ms-trigger');
  if (trigger) trigger.click();
  else host.renderRoot.querySelector('.ms-toggle').click();
  await host.updateComplete;
};

export const Open = {args: {value: ['billing']}, play: open};

export const Searching = {
  args: {value: ['now-learning', 'billing']},
  play: async (context) => {
    await open(context);
    const host = await hostOf(context.canvasElement);
    const input = host.renderRoot.querySelector('.ms-input, .ms-search');
    if (!input) return;
    input.value = 'serv';
    input.dispatchEvent(new Event('input', {bubbles: true}));
    await host.updateComplete;
  }
};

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
