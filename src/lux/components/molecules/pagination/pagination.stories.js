import {attr, json} from '@playbook/story';
import './pagination.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-pagination';

const pager = ({page, pageCount, pageSize, pageSizes, mode, summary}) =>
  `<${TAG} page="${attr(page)}" page-count="${attr(pageCount)}" page-size="${attr(pageSize)}" page-sizes="${json(pageSizes)}" mode="${attr(mode)}" summary="${attr(summary)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/Pagination',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {page: 5, pageCount: 10, pageSize: 25, pageSizes: [], mode: 'numbered', summary: ''},
  render: pager
};

export const Default = {};

export const FirstPage = {args: {page: 1, pageCount: 40}};

export const LastPage = {args: {page: 40, pageCount: 40}};

export const Simple = {args: {page: 3, pageCount: 9, mode: 'simple'}};

export const WithPageSize = {
  args: {page: 1, pageCount: 4, pageSize: 50, pageSizes: [25, 50, 100], summary: 'Showing 1–50 of 184 conversations'}
};

export const SinglePage = {args: {page: 1, pageCount: 1}};

export const LongText = {
  args: {
    page: 2,
    pageCount: 1200,
    pageSize: 25,
    pageSizes: [10, 25, 50],
    summary: 'Showing 26–50 of 29,904 conversations from the last twelve months across every agent and channel'
  }
};
