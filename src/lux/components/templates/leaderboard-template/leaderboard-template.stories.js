import {json} from '@playbook/story';
import './leaderboard-template.js';
import {
  LEADERBOARD,
  LEADERBOARD_EMPTY,
  LEADERBOARD_EMPTY_FILTERED,
  LEADERBOARD_EMPTY_TABLE,
  LEADERBOARD_ERROR,
  LEADERBOARD_LIVE,
  LEADERBOARD_LOADING,
  LEADERBOARD_LONG,
  LEADERBOARD_SELECTED
} from '../../fixtures/leaderboard.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-leaderboard-template';

const render = ({data}) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Leaderboard Template',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  args: {data: LEADERBOARD},
  render
};

export const Default = {};

export const Loading = {args: {data: LEADERBOARD_LOADING}};

export const Empty = {args: {data: LEADERBOARD_EMPTY}};

// Only the funnel errors; the other sections render.
export const Error = {args: {data: LEADERBOARD_ERROR}};

export const LongText = {args: {data: LEADERBOARD_LONG}};

export const LiveData = {args: {data: LEADERBOARD_LIVE}};

export const RowSelected = {args: {data: LEADERBOARD_SELECTED}};

export const EmptyTable = {args: {data: LEADERBOARD_EMPTY_TABLE}};

// No rows under a filter that is off its default: the table offers Clear filters.
export const EmptyFiltered = {args: {data: LEADERBOARD_EMPTY_FILTERED}};

// The quick filter starts on Under-performing; the rows show only that group.
export const QuickFilterSeeded = {args: {data: {...LEADERBOARD, initial: {...LEADERBOARD.initial, quickFilter: 'under'}}}};
