import {json} from '@playbook/story';
import './record-detail-template.js';
import {makeRecordDetailData, RECORD_DETAIL_DATA} from '../../fixtures/record-detail.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-record-detail-template';

// The page data is one JSON attribute, so the story passes the whole object.
const render = ({data}) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Record Detail Template',
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  args: {data: RECORD_DETAIL_DATA},
  render
};

export const Default = {};

export const Loading = {
  args: {
    data: makeRecordDetailData({summaryState: 'loading', turnsState: 'loading', traceState: 'loading'})
  }
};

export const Empty = {
  args: {
    data: makeRecordDetailData({
      turns: [],
      turnsState: 'empty',
      turnsMessage: 'No session turns were recorded for this conversation.',
      traceNodes: [],
      traceState: 'empty'
    })
  }
};

// One section errors; the record summary, the alert and the trace tabs still render.
export const Error = {
  args: {
    data: makeRecordDetailData({turnsState: 'error', turnsMessage: 'Could not load session turns. Try again.'})
  }
};

export const LongText = {args: {data: makeRecordDetailData({long: true})}};

export const TreeView = {args: {data: makeRecordDetailData({view: 'tree'})}};

export const WaterfallView = {args: {data: makeRecordDetailData({view: 'waterfall'})}};

export const GraphView = {args: {data: makeRecordDetailData({view: 'graph'})}};
