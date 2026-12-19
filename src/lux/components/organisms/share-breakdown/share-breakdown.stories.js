import {attr, json} from '@playbook/story';
import './share-breakdown.js';
import {ANSWER_SOURCES, MODEL_COST, MODEL_COST_NOTE, QUESTION_OUTCOMES} from '../../fixtures/summaries.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-share-breakdown';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({heading, description, segments, total, legend, barSize, note, badge}) =>
  `<${TAG} heading="${attr(heading)}" description="${attr(description)}" segments="${json(segments)}" total="${json(total)}" legend="${attr(legend)}" bar-size="${attr(barSize)}" note="${json(note)}" badge="${json(badge)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Share Breakdown',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    heading: MODEL_COST.heading,
    description: MODEL_COST.description,
    segments: MODEL_COST.segments,
    total: MODEL_COST.total,
    legend: MODEL_COST.legend,
    barSize: MODEL_COST.barSize,
    note: null,
    badge: MODEL_COST.badge
  },
  render
};

export const Default = {};

export const Empty = {
  args: {description: '', segments: [], total: null, badge: null}
};

// Degenerate numbers: a zero, a negative, a missing value and a huge segment.
export const EdgeValues = {
  args: {
    segments: [
      {label: 'Zero', value: 0},
      {label: 'Huge', value: 1500000},
      {label: 'Negative', value: -40},
      {label: 'Missing', value: null}
    ],
    total: {value: 1500000, format: 'compact', delta: {value: -0.5, format: 'percent'}}
  }
};

export const LongText = {
  args: {
    heading: 'Estimated model cost by model family, deployment region and token class for the selected cohort',
    description:
      'Estimated from token usage in every conversation, not billed spend, and split by the model that served each request.',
    segments: [
      {label: 'Large model for long-context retrieval across every connected knowledge source', value: 121.4, valueText: '$121.40', meta: '3.1M tok'},
      {label: 'Small model', value: 48.1, valueText: '$48.10', meta: '9.8M tok'},
      {label: 'Embedding model', value: 14.7, valueText: '$14.70', meta: '12.4M tok'}
    ]
  }
};

export const GridLegend = {
  args: {
    heading: QUESTION_OUTCOMES.heading,
    description: QUESTION_OUTCOMES.description,
    segments: QUESTION_OUTCOMES.segments,
    total: QUESTION_OUTCOMES.total,
    legend: QUESTION_OUTCOMES.legend,
    barSize: QUESTION_OUTCOMES.barSize,
    badge: null
  }
};

export const InlineLegend = {
  args: {
    heading: ANSWER_SOURCES.heading,
    description: ANSWER_SOURCES.description,
    segments: ANSWER_SOURCES.segments,
    total: null,
    legend: ANSWER_SOURCES.legend,
    barSize: ANSWER_SOURCES.barSize,
    badge: null
  }
};

export const PartialNote = {args: {note: MODEL_COST_NOTE}};
