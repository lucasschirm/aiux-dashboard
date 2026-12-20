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

// The lookup finds nothing: the message shows inline under the ID field, and the failed-tool warning stays in the alert.
export const LookupError = {
  args: {
    data: makeRecordDetailData({
      traceId: 'nope-123',
      lookupError: 'No conversation matches nope-123. Check the ID and try again.'
    })
  }
};

// The not-found state is shown once, in the record summary: a real heading and its message, no generic
// "Nothing to show yet". The turns and trace sections are empty and quiet.
export const NotFoundHeading = {
  args: {
    data: makeRecordDetailData({
      summaryState: 'empty',
      summaryMessage: 'No conversation has the ID nope.',
      stateHeading: 'Conversation not found',
      traceId: 'nope',
      alertMessage: '',
      turns: [],
      traceNodes: []
    })
  }
};

// The record did not load: the summary shows the h1, the message and Retry; the trace tabs and panels are hidden.
export const LoadError = {
  args: {
    data: (() => {
      const data = makeRecordDetailData({
        summaryState: 'error',
        summaryMessage: 'Could not load this conversation.',
        turns: [],
        turnsState: 'error',
        turnsMessage: 'Could not load session turns. Try again.',
        traceNodes: [],
        traceState: 'error',
        traceMessage: 'Could not load the trace. Try again.',
        alertMessage: ''
      });
      // The fixture gives one heading to every section; only the summary names the error.
      return {...data, summary: {...data.summary, stateHeading: 'Conversation could not be loaded'}};
    })()
  }
};

// The score save was rejected: the error shows under the score form.
export const ScoreSaveError = {
  args: {
    data: makeRecordDetailData({
      view: 'graph',
      scoreStatus: {state: 'error', message: 'Could not save the score. Try again.'}
    })
  }
};

// The graph is filtered to Turn 1 by the page's turn value.
export const TurnSelected = {args: {data: makeRecordDetailData({view: 'graph', turn: '0'})}};
