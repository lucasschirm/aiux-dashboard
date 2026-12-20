import {attr, json} from '@playbook/story';
import './breadcrumbs.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-breadcrumbs';

const crumbs = ({items, label}) => `<${TAG} items="${json(items)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/Breadcrumbs',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    items: [
      {label: 'Overview', href: '#overview'},
      {label: 'Insights', href: '#insights'},
      {label: 'Analytics'}
    ],
    label: ''
  },
  render: crumbs
};

export const Default = {};

export const WithIds = {
  args: {
    items: [
      {label: 'Explore', id: 'explore'},
      {label: 'Records', id: 'records'},
      {label: 'Conversation details'}
    ],
    label: 'Trail'
  }
};

export const LongText = {
  args: {
    items: [
      {label: 'Administration and governance for every conversation widget deployed across all regions', href: '#admin'},
      {label: 'Widget leaderboard for the autumn cohort of sample users and live traffic', href: '#leaderboard'},
      {label: 'Per-widget conversion funnel with the full attribution window and every recorded step'}
    ]
  }
};
