import {attr} from '@playbook/story';
import './section-card.js';
import '../../atoms/status-badge/status-badge.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-section-card';
const BADGE = 'x-2350307-dashboar-dashboard-boilerplate-status-badge';

const card = (args, children = '') =>
  `<${TAG} heading="${attr(args.heading)}" heading-level="${attr(args.headingLevel)}" description="${attr(args.description)}" state="${attr(args.state)}" state-message="${attr(args.stateMessage)}" accent="${attr(args.accent)}"${args.dashed ? ' dashed' : ''}${args.compact ? ' compact' : ''}>${children}</${TAG}>`;

const CONTENT = '<p style="margin:0;font-size:13px">Conversations per agent over the last 28 days.</p>';

const base = {
  heading: 'Top agents',
  headingLevel: 2,
  description: 'Counts overlap, so do not sum them.',
  state: 'ready',
  stateMessage: '',
  accent: '',
  dashed: false,
  compact: false
};

export default {
  title: 'Components/Molecules/Section Card',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: base,
  render: (args) => card(args, CONTENT)
};

export const Default = {};

export const LongText = {
  args: {
    heading: 'Conversations resolved by each agent across every region and every topic in the selected cohort',
    description:
      'Counts are grouped by the agent that handled the final turn, and a conversation that moved between agents is counted once for each of them.',
    accent: 'info'
  },
  render: (args) =>
    card(
      args,
      '<p style="margin:0;font-size:13px;overflow-wrap:anywhere">Supercalifragilisticexpialidocious-agent-identifier-that-has-no-spaces-at-all-for-wrapping-tests</p>'
    )
};

export const WithActions = {
  args: {accent: 'primary'},
  render: (args) =>
    `<${TAG} heading="${attr(args.heading)}" description="${attr(args.description)}" accent="${attr(args.accent)}"><button slot="actions" type="button" class="aiux-btn aiux-btn-sm">Refresh</button>${CONTENT}</${TAG}>`
};

// A badge slot next to the actions slot, both children of the card element.
export const WithBadgeAndActions = {
  args: {accent: 'success'},
  render: (args) =>
    `<${TAG} heading="${attr(args.heading)}" description="${attr(args.description)}" accent="${attr(args.accent)}"><${BADGE} slot="badge" tone="info" label="Preview"></${BADGE}><button slot="actions" type="button" class="aiux-btn aiux-btn-sm">Refresh</button>${CONTENT}</${TAG}>`
};

// A footer link: the footer slot is padded to the body's inset, so the link is not flush on the card edge.
export const WithFooter = {
  render: (args) => card(args, `${CONTENT}<a slot="footer" href="#agents">View all agents</a>`)
};

export const Loading = {args: {state: 'loading', heading: 'Agent runs'}};

export const Empty = {args: {state: 'empty', heading: 'Conversations', stateMessage: 'No conversations match these filters.'}};

export const ErrorState = {args: {state: 'error', heading: 'Resolution rate', stateMessage: 'The server ran into a problem. Try again in a moment.'}};

export const Stale = {
  args: {state: 'stale', heading: 'Sessions', stateMessage: 'The snapshot is more than 10 minutes behind; previous numbers stay visible.'}
};

export const Partial = {
  args: {state: 'partial', heading: 'Tool calls', stateMessage: 'Partial: scan limit reached (50,001 rows).'}
};

export const Preparing = {
  args: {state: 'preparing', heading: 'Analytics', stateMessage: 'Analytics are being prepared. This page checks again automatically.'}
};

export const NoAccess = {
  args: {state: 'no-access', heading: 'Audit log', stateMessage: 'Your administrator manages access.'}
};
