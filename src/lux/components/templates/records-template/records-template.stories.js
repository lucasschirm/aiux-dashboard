import {json} from '@playbook/story';
import './records-template.js';
import {makeRecordsData, RECORDS_DATA, RECORDS_FILTERED_APPLIED, RECORDS_SHEET_DRAFT} from '../../fixtures/records.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-records-template';

// The page data is one JSON attribute, so the story passes the whole object.
const render = ({data}) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Records Template',
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  args: {data: RECORDS_DATA},
  render
};

export const Default = {};

export const Loading = {args: {data: makeRecordsData({state: 'loading'})}};

export const Empty = {
  args: {data: makeRecordsData({rows: [], total: 0, state: 'empty', stateMessage: 'Conversations appear here once users start chatting.'})}
};

export const Error = {
  args: {data: makeRecordsData({state: 'error', stateMessage: 'Could not load conversations. Try again.'})}
};

export const LongText = {args: {data: makeRecordsData({long: true})}};

export const Cards = {args: {data: makeRecordsData({density: 'cards'})}};

export const Compact = {args: {data: makeRecordsData({density: 'compact'})}};

export const Filtered = {args: {data: makeRecordsData({applied: RECORDS_FILTERED_APPLIED, viewId: 'faulted'})}};

export const NoResults = {
  args: {data: makeRecordsData({applied: {id: '', user: 'nobody@example.com', agent: '', state: '', timeframe: ''}})}
};

export const MobileSheetOpen = {
  args: {
    data: makeRecordsData({
      sheetOpen: true,
      draft: RECORDS_SHEET_DRAFT,
      applied: {id: '', user: '', agent: '', state: '', timeframe: ''}
    })
  }
};
