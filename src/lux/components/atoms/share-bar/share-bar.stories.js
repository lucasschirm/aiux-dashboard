import {attr, json} from '@playbook/story';
import './share-bar.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-share-bar';

// The total attribute is omitted when unset, so the shares sum to the total.
const shareBar = ({segments, total, size, label, caption}) =>
  `<${TAG} segments="${json(segments)}"${total === undefined || total === null ? '' : ` total="${attr(total)}"`} size="${attr(size)}" label="${attr(label)}" caption="${attr(caption)}"></${TAG}>`;

const SOURCES = [
  {label: 'Similar issue', value: 40.3},
  {label: 'Knowledge', value: 33.4},
  {label: 'Additional', value: 24.2},
  {label: 'No answer', value: 2.1, color: 'var(--color-border-default)'}
];

export default {
  title: 'Components/Atoms/Share Bar',
  parameters: {aiux: {mocks: []}},
  args: {segments: SOURCES, total: null, size: 'md', label: 'Answer sources', caption: 'Share of all answers'},
  render: shareBar
};

export const Default = {};

export const Remainder = {
  args: {
    segments: [
      {label: 'Resolved', value: 60},
      {label: 'Open', value: 20}
    ],
    total: 100,
    label: 'Ticket outcomes',
    caption: '20% of tickets are still open; the empty part is not yet categorised'
  }
};

export const ExtraLarge = {args: {size: 'xl', caption: 'Largest bar size'}};

export const EdgeValues = {
  args: {
    segments: [
      {label: 'Huge', value: 1000000},
      {label: 'Negative', value: -5}
    ],
    total: null,
    label: 'Edge values',
    caption: 'Huge value and a negative share'
  }
};

export const LongText = {
  args: {
    segments: [
      {label: 'Questions about the refund policy for annual enterprise subscriptions', value: 45},
      {label: 'Questions about invoices issued in a currency other than the account currency', value: 35},
      {label: 'Other', value: 20}
    ],
    label: 'Top topics of billing questions in the enterprise support queue this quarter',
    caption: 'Share of billing questions, enterprise queue'
  }
};
