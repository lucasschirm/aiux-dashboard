import {attr, json} from '@playbook/story';
import './page-header.js';
import '../../atoms/status-badge/status-badge.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-page-header';
const BADGE = 'x-2350307-dashboar-dashboard-boilerplate-status-badge';

const header = ({eyebrow, breadcrumbs, heading, lead, caption}, children = '') =>
  `<${TAG} eyebrow="${attr(eyebrow)}" breadcrumbs="${json(breadcrumbs)}" heading="${attr(heading)}" lead="${attr(lead)}" caption="${attr(caption)}">${children}</${TAG}>`;

const WITH_SLOTS = `<${BADGE} slot="badges" tone="warning" label="Analytics delayed · View details" dot></${BADGE}><button slot="actions" type="button" class="aiux-btn aiux-btn-sm">Refresh</button><button slot="actions" type="button" class="aiux-btn aiux-btn-sm aiux-btn-primary">Export</button>`;

export default {
  title: 'Components/Molecules/Page Header',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    eyebrow: 'Workspace',
    breadcrumbs: [],
    heading: 'Overview',
    lead: 'How conversations, agents and outcomes are trending. Every number links to the records behind it.',
    caption: 'Data through Dec 18, 2026, 4:34 PM'
  },
  render: (args) => header(args)
};

export const Default = {};

export const LongText = {
  args: {
    heading: 'Conversation analytics for every widget, agent and trace in the selected cohort across all regions',
    lead: 'Conversations, agent activity, tool performance and user outcomes for the selected cohort, with every metric linked to the records behind it and a full explanation of how each rate is calculated.',
    caption: 'Data through Dec 18, 2026, 4:34 PM · the snapshot is refreshed every ten minutes from the audit history table'
  }
};

export const Empty = {
  args: {eyebrow: 'Workspace', heading: '', lead: '', caption: ''}
};

export const WithBreadcrumbs = {
  args: {
    breadcrumbs: [
      {label: 'Overview', href: '#overview'},
      {label: 'Insights', href: '#insights'},
      {label: 'Analytics'}
    ],
    heading: 'Conversation analytics',
    lead: 'Conversations, agent activity, tool performance and user outcomes for the selected cohort.'
  }
};

export const WithBadgesAndActions = {
  args: {heading: 'Widget leaderboard', lead: 'Which cards users see, act on and finish, per widget.', caption: 'Data as of Dec 2, 2026, 2:14 AM'},
  render: (args) => header(args, WITH_SLOTS)
};
