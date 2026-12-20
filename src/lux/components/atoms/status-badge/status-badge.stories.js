import {attr} from '@playbook/story';
import './status-badge.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-badge';

const badge = ({tone, label, size, dot, icon, href, tooltip}) =>
  `<${TAG} tone="${attr(tone)}" label="${attr(label)}" size="${attr(size)}"${dot ? ' dot' : ''} icon="${attr(icon)}" href="${attr(href)}" tooltip="${attr(tooltip)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Status Badge',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {tone: 'success', label: 'Healthy', size: 'sm', dot: false, icon: '', href: '', tooltip: ''},
  render: badge
};

export const Default = {};

export const Warning = {args: {tone: 'warning', label: 'Delayed'}};

export const Serious = {args: {tone: 'serious', label: 'Serious'}};

export const Neutral = {args: {tone: 'neutral', label: '6 ranked items'}};

export const Large = {args: {tone: 'info', label: 'Preview', size: 'lg'}};

export const WithDot = {args: {tone: 'warning', label: 'Analytics delayed · View details', dot: true}};

export const WithIcon = {args: {tone: 'error', label: 'Failed', icon: 'circle-close'}};

export const AsLink = {
  args: {tone: 'warning', label: 'Data quality: 2 notices', dot: true, href: '#logs', size: 'lg'}
};

export const LongText = {
  args: {
    tone: 'info',
    label:
      'Preview mode — changes are not recorded and every metric on this page uses sample data from the last thirty days'
  }
};
