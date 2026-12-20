import {json} from '@playbook/story';
import './logs-template.js';
import {
  LOGS_DATA,
  LOGS_EMPTY,
  LOGS_ERROR,
  LOGS_LEVEL_SELECTED,
  LOGS_LOADING,
  LOGS_LONG_TEXT,
  LOGS_NO_RESULTS,
  LOGS_SEARCHING
} from '../../fixtures/logs.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-logs-template';

const render = ({data}) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Logs Template',
  args: {data: LOGS_DATA},
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  render
};

export const Default = {};

export const Loading = {args: {data: LOGS_LOADING}};

export const Empty = {args: {data: LOGS_EMPTY}};

export const Error = {args: {data: LOGS_ERROR}};

export const LongText = {args: {data: LOGS_LONG_TEXT}};

export const LevelSelected = {args: {data: LOGS_LEVEL_SELECTED}};

export const Searching = {args: {data: LOGS_SEARCHING}};

export const NoResults = {args: {data: LOGS_NO_RESULTS}};
