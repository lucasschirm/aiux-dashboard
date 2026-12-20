import {json} from '@playbook/story';
import './feed-template.js';
import {
  FEED,
  FEED_EMPTY,
  FEED_ERROR,
  FEED_GUIDE,
  FEED_LOADING,
  FEED_LONG,
  FEED_PREVIEWING,
  FEED_TABLE,
  FEED_UNKNOWN_PREVIEW
} from '../../fixtures/feed.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-feed-template';

const render = ({data}) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Feed Template',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  args: {data: FEED},
  render
};

export const Default = {};

export const Loading = {args: {data: FEED_LOADING}};

export const Empty = {args: {data: FEED_EMPTY}};

// The feed errors; recent users and the preview controls still render.
export const Error = {args: {data: FEED_ERROR}};

export const LongText = {args: {data: FEED_LONG}};

export const Previewing = {args: {data: FEED_PREVIEWING}};

export const TableView = {args: {data: FEED_TABLE}};

export const GuideOpen = {args: {data: FEED_GUIDE}};

// A preview name that matches no user: the own feed with the notice above it.
export const UnknownPreview = {args: {data: FEED_UNKNOWN_PREVIEW}};
