import {attr} from '@playbook/story';
import './confirm-dialog.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-confirm-dialog';

const dialog = ({open, heading, message, confirmLabel, cancelLabel, tone}) =>
  `<${TAG}${open ? ' open' : ''} heading="${attr(heading)}" message="${attr(message)}" confirm-label="${attr(confirmLabel)}" cancel-label="${attr(cancelLabel)}" tone="${attr(tone)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/Confirm Dialog',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    open: true,
    heading: 'Delete this widget?',
    message: 'It will be removed for everyone. This cannot be undone.',
    confirmLabel: '',
    cancelLabel: '',
    tone: 'danger'
  },
  render: dialog
};

export const Open = {};

export const Primary = {args: {heading: 'Publish this layout?', message: 'Viewers see the new layout straight away.', confirmLabel: 'Publish', tone: 'primary'}};

export const LongText = {
  args: {
    heading: 'Delete this widget and all of its saved snapshots from every board?',
    message: 'Every placement is removed for all users. Boards that use it show an empty state.',
    confirmLabel: 'Delete widget and snapshots'
  }
};
