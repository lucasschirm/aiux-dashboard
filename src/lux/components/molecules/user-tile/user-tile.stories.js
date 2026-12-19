import {attr} from '@playbook/story';
import './user-tile.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-user-tile';

const tile = ({name, email, lastSeen, actionLabel, value}) =>
  `<${TAG} name="${attr(name)}" email="${attr(email)}" last-seen="${attr(lastSeen)}" action-label="${attr(actionLabel)}" value="${attr(value)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/User Tile',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    name: 'OneCX User018',
    email: 'onecx_user018@example.com',
    lastSeen: '2026-12-18T06:40:00Z',
    actionLabel: '',
    value: 'onecx_user018'
  },
  render: tile
};

export const Default = {};

export const Empty = {args: {name: '', email: '', lastSeen: '', actionLabel: '', value: ''}};

export const LongText = {
  args: {
    name: 'Onecx User With An Extremely Long Display Name From The Directory',
    email: 'onecx_user_with_a_very_long_handle_for_testing@subdomain.example.com',
    lastSeen: '2026-12-17T18:18:00Z',
    actionLabel: 'Open the feed for this person',
    value: 'onecx_user_long'
  }
};
