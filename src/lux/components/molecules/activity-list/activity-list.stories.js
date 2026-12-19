import {attr, json} from '@playbook/story';
import './activity-list.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-activity-list';

const list = ({items, variant, label, emptyText}) =>
  `<${TAG} items="${json(items)}" variant="${attr(variant)}" label="${attr(label)}" empty-text="${attr(emptyText)}"></${TAG}>`;

const ATTENTION = [
  {
    id: 'tool-error',
    title: 'Tool error rate 7.4% on “GSDR AI search tool”',
    meta: 'Above the 5% monitor threshold for 2 days · 41 of 556 executions',
    icon: {name: 'lightning', tone: 'error'},
    action: {label: 'Investigate'}
  },
  {
    id: 'snapshot-behind',
    title: 'Analytics snapshot is 14 minutes behind',
    meta: 'Numbers stay visible; the newest conversations may be missing',
    icon: {name: 'clock', tone: 'warning'},
    action: {label: 'Details', href: '#logs'}
  },
  {
    id: 'intent',
    title: 'Intent matching unavailable for 3 users',
    meta: 'Cards are still ranked, without intent signals',
    icon: {name: 'user', tone: 'warning'},
    action: {label: 'Open feed', href: '#feed'}
  },
  {
    id: 'widgets',
    title: '2 widgets were never shown in 28 days',
    meta: '“Welcome tour” and “Renew subscription”',
    icon: {name: 'circle-info', tone: 'info'},
    action: {label: 'Leaderboard', href: '#leaderboard'}
  }
];

const RECENT = [
  {id: 'vpn', title: 'vpn access issue', href: '#records/vpn', meta: 'onecx_user018 · Resolution Retriever', time: '6:41 AM', badge: {tone: 'info', label: 'Open'}},
  {id: 'cases', title: 'Show me list of cases', href: '#records/cases', meta: 'onecx_user001 · MyNow Hub CX Agent', time: 'Yesterday', badge: {tone: 'info', label: 'Open'}},
  {id: 'cs9775757', title: 'Update case CS9775757', href: '#records/cs9775757', meta: 'onecx_user001 · MyNow Hub CX Agent', time: 'Yesterday', badge: {tone: 'success', label: 'Resolved'}},
  {id: 'user013', title: 'show me onecx user013 cases', href: '#records/user013', meta: 'onecx_user014 · MyNow Hub CX Agent', time: 'Dec 14', badge: {tone: 'error', label: 'Failed'}},
  {id: 'plugin', title: 'Plugin activation fails with an error, how do I fix it?', href: '#records/plugin', meta: 'onecx_user003 · Resolution Retriever', time: 'Dec 15', badge: {tone: 'success', label: 'Resolved'}}
];

const TIMELINE = [
  {id: 'upgrade', title: 'Upgrade available', meta: 'Title changed; boost tier 1 → 2', date: 'Dec 1'},
  {id: 'campaign', title: 'Knowledge 26 campaign', meta: 'Eligibility widened to all external users', date: 'Nov 27'},
  {id: 'survey', title: 'Survey request', meta: 'Deactivated, then re-activated', date: 'Nov 20'},
  {id: 'welcome', title: 'Welcome tour', meta: 'Created', date: 'Nov 14'}
];

export default {
  title: 'Components/Molecules/Activity List',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {items: RECENT, variant: 'recent', label: 'Recent conversations', emptyText: ''},
  render: list
};

export const Default = {};

export const Attention = {args: {items: ATTENTION, variant: 'attention', label: 'Needs attention'}};

export const Recent = {args: {items: RECENT, variant: 'recent', label: 'Recent conversations'}};

export const Empty = {args: {items: [], variant: 'recent', label: 'Recent conversations', emptyText: 'No recent conversations'}};

export const Timeline = {args: {items: TIMELINE, variant: 'timeline', label: 'Widget changes'}};


export const LongText = {
  args: {
    items: [
      {
        id: 'long',
        title: 'Plugin activation fails with a very long error message that keeps going about the licence server, the proxy and the retry policy',
        href: '#records/long',
        meta: 'onecx_user003 · Resolution Retriever with an agent name that is much longer than the column around it',
        time: 'Dec 15',
        badge: {tone: 'warning', label: 'Waiting for a reply from the support team'}
      }
    ],
    variant: 'recent',
    label: 'Recent conversations'
  }
};
