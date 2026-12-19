import {attr, json} from '@playbook/story';
import './bar-list.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-bar-list';

const barList = ({items, format, ranked, barSize, tone, label}) =>
  `<${TAG} items="${json(items)}" format="${attr(format)}"${ranked ? ' ranked' : ''} bar-size="${attr(barSize)}" tone="${attr(tone)}" label="${attr(label)}"></${TAG}>`;

const AGENTS = [
  {label: 'CX Agent', value: 1129},
  {label: 'Retriever', value: 693},
  {label: 'Summarizer', value: 214},
  {label: 'Knowledge', value: 156},
  {label: 'Survey', value: 88}
];

export default {
  title: 'Components/Molecules/Bar List',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {items: AGENTS, format: 'integer', ranked: false, barSize: 'md', tone: 'series-1', label: 'Agent runs'},
  render: barList
};

export const Default = {};

export const Empty = {args: {items: [], label: 'Agent runs'}};

export const EdgeValues = {
  args: {
    items: [
      {label: 'Huge', value: 1000000},
      {label: 'Zero', value: 0},
      {label: 'Negative', value: -5},
      {label: 'Missing', value: null}
    ],
    format: 'number',
    label: 'Edge values'
  }
};

export const LongText = {
  args: {
    items: [
      {label: 'Questions about the refund policy for annual enterprise subscriptions', value: 1129},
      {label: 'Questions about invoices issued in a currency other than the account currency', value: 693},
      {label: 'Other', value: 214}
    ],
    label: 'Top topics of billing questions in the enterprise support queue this quarter'
  }
};

export const Ranked = {args: {ranked: true, label: 'Top agents'}};

export const WithLinks = {
  args: {
    items: [
      {label: 'CX Agent', value: 1129, href: '#agent-cx'},
      {label: 'Retriever', value: 693, href: '#agent-retriever'},
      {label: 'Survey', value: 88}
    ],
    ranked: true,
    barSize: 'sm',
    label: 'Top agents'
  }
};
