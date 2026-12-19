import {attr, json} from '@playbook/story';
import './refine-panel.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import {REFINE_EDGE_GROUPS, REFINE_EMPTY_GROUPS, REFINE_GROUPS, REFINE_LONG_GROUPS} from '../../fixtures/filters.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-refine-panel';
const OVERLAY = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';

// result-count is omitted when null, so the button reads "Show results".
const panel = ({groups, resultCount}) =>
  `<${TAG} groups="${json(groups)}"${resultCount === null ? '' : ` result-count="${attr(resultCount)}"`}></${TAG}>`;

// The refine panel is the overlay's content: the overlay supplies the heading and close button.
const inOverlay = (placement, heading) => (args) =>
  `<${OVERLAY} open placement="${attr(placement)}" heading="${attr(heading)}">${panel(args)}</${OVERLAY}>`;

export default {
  title: 'Components/Organisms/Refine Panel',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {groups: REFINE_GROUPS, resultCount: 42},
  render: panel
};

export const Default = {};

export const Empty = {args: {groups: REFINE_EMPTY_GROUPS, resultCount: 0}};

export const LongText = {args: {groups: REFINE_LONG_GROUPS, resultCount: 12345}};

export const EdgeValues = {args: {groups: REFINE_EDGE_GROUPS, resultCount: 1000000}};

export const InSheet = {render: inOverlay('bottom', 'Filters')};

export const InDrawer = {render: inOverlay('end', 'Refine results')};
