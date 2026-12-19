import {attr, json} from '@playbook/story';
import './record-list.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-record-list';

const list = ({items, leading, trailing, actionLabel, highlight, label}) =>
  `<${TAG} items="${json(items)}" leading="${attr(leading)}" trailing="${attr(trailing)}" action-label="${attr(actionLabel)}" highlight="${attr(highlight)}" label="${attr(label)}"></${TAG}>`;

const ROWS = [
  {id: 'vpn', title: 'vpn access issue', lines: ['onecx_user018 · Resolution Retriever'], tone: 'info', badge: {tone: 'info', label: 'Open'}, time: '2026-12-18T06:41:00Z'},
  {id: 'cases', title: 'Show me list of cases', lines: ['onecx_user001 · MyNow Hub CX Agent', 'Open · Yesterday'], tone: 'info', badge: {tone: 'info', label: 'Open'}, time: 'Yesterday'},
  {id: 'cs', title: 'Update case CS9775757', lines: ['onecx_user001 · MyNow Hub CX Agent', 'Resolved · Yesterday'], tone: 'success', badge: {tone: 'success', label: 'Resolved'}, time: 'Yesterday'},
  {id: 'user013', title: 'show me onecx user013 cases', lines: ['onecx_user014 · MyNow Hub CX Agent', 'Failed · Dec 14'], tone: 'error', badge: {tone: 'error', label: 'Failed'}, time: 'Dec 14'}
];

const STATS = [
  {id: 'welcome', title: 'Welcome tour', lines: ['Hero · Homepage'], stats: [{label: 'Shown', valueText: '1,822'}, {label: 'Engaged', valueText: '342'}, {label: 'Dismiss', valueText: '18'}], trend: [4, 6, 5, 8, 7, 9, 11, 10]},
  {id: 'renew', title: 'Renew subscription', lines: ['Card · Homepage'], stats: [{label: 'Shown', valueText: '904'}, {label: 'Engaged', valueText: '51'}, {label: 'Dismiss', valueText: '77'}], trend: [9, 8, 8, 7, 6, 6, 5, 5]}
];

export default {
  title: 'Components/Molecules/Record List',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {items: ROWS, leading: 'none', trailing: 'chevron', actionLabel: '', highlight: '', label: 'Conversations'},
  render: list
};

export const Default = {};


export const Empty = {args: {items: [], label: 'Conversations'}};

export const WithDots = {args: {items: ROWS, leading: 'dot', label: 'Conversations by state'}};

export const WithBadges = {args: {items: ROWS, leading: 'badge', label: 'Conversations with status'}};

export const WithStats = {args: {items: STATS, leading: 'none', trailing: 'chevron', label: 'Widgets by engagement'}};

export const Highlighted = {
  args: {
    items: [
      {id: 'timeout', title: 'Task timeout after timeout in the GSDR search tool', lines: ['Timeout after 30 s · tool call'], tone: 'error'}
    ],
    leading: 'dot',
    highlight: 'timeout',
    label: 'Failed runs'
  }
};

export const WithAction = {
  args: {items: ROWS, trailing: 'action', actionLabel: 'Edit', label: 'Users to edit'}
};

export const LongText = {
  args: {
    items: [
      {
        id: 'long',
        title: 'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and every retry the agent made',
        lines: ['onecx_user003 · Resolution Retriever with an agent name that is far longer than a phone column allows'],
        tone: 'warning',
        badge: {tone: 'warning', label: 'Waiting for a reply'},
        time: 'Dec 15'
      }
    ],
    leading: 'dot',
    label: 'Long text'
  }
};
