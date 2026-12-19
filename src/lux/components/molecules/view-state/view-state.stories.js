import {attr} from '@playbook/story';
import './view-state.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-view-state';

const view = ({state, heading, body, actionLabel, progress}) =>
  `<${TAG} state="${attr(state)}" heading="${attr(heading)}" body="${attr(body)}" action-label="${attr(actionLabel)}"${progress === null || progress === undefined ? '' : ` progress="${attr(progress)}"`}></${TAG}>`;

export default {
  title: 'Components/Molecules/View State',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    state: 'empty',
    heading: 'No conversations match',
    body: 'Try a wider timeframe.',
    actionLabel: 'Clear filters',
    progress: null
  },
  render: view
};

export const Default = {};

export const Empty = {
  args: {
    state: 'empty',
    heading: 'No conversations match',
    body: 'Try a wider timeframe.',
    actionLabel: 'Clear filters',
    progress: null
  }
};

export const Loading = {args: {state: 'loading', heading: '', body: '', actionLabel: ''}};

export const NoAccess = {
  args: {state: 'no-access', heading: "You don't have access to this view", body: 'Your administrator manages access.', actionLabel: ''}
};

export const ErrorState = {
  args: {state: 'error', heading: 'Could not load this data', body: 'The server ran into a problem. Try again in a moment.', actionLabel: ''}
};

export const Preparing = {
  args: {state: 'preparing', heading: 'Preparing analytics', body: 'Analytics are being prepared. This page checks again automatically.', progress: 40}
};

export const Stale = {
  args: {state: 'stale', heading: 'Analytics delayed · View details', body: 'The snapshot is more than 10 minutes behind; previous numbers stay visible.'}
};

export const Partial = {
  args: {state: 'partial', heading: 'Partial data', body: 'Partial: scan limit reached (50,001 rows).'}
};

export const LongText = {
  args: {
    state: 'error',
    heading: 'The conversation records for this cohort could not be loaded from the analytics service because the request timed out',
    body: 'Try again in a moment. If the problem continues, check the data quality notices on the Logs page for the affected source table and time range.',
    actionLabel: 'Retry'
  }
};
