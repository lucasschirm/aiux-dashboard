import {attr, json} from '@playbook/story';
import './health-score-card.js';
import {HEALTH} from '../../fixtures/summaries.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-health-score-card';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({heading, description, score, delta, target, status, subscores, linkLabel, href}) =>
  `<${TAG} heading="${attr(heading)}" description="${attr(description)}"${score === null || score === undefined ? '' : ` score="${attr(score)}"`} delta="${json(delta)}" target="${attr(target)}" status="${json(status)}" subscores="${json(subscores)}" link-label="${attr(linkLabel)}" href="${attr(href)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Health Score Card',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {...HEALTH},
  render
};

export const Default = {};

export const Empty = {
  args: {score: null, delta: null, status: null, subscores: [], linkLabel: '', href: ''}
};

// Degenerate numbers: a score above 100, a zero change, missing and huge sub-scores.
export const EdgeValues = {
  args: {
    score: 150,
    delta: {value: -1200000, format: 'compact'},
    subscores: [
      {label: 'Reliability', value: null},
      {label: 'Resolution', value: 1000000},
      {label: 'Engagement', value: -5},
      {label: 'Cost efficiency', value: 0}
    ]
  }
};

export const LongText = {
  args: {
    heading: 'Health score across every agent, topic and region in the selected cohort this month',
    description:
      'Weighted from four signals that are each measured over the selected period and compared with the target set for the whole workspace.',
    subscores: [
      {label: 'Reliability of tool calls and retrieval across every connected source', value: 94},
      {label: 'Resolution', value: 71},
      {label: 'Engagement', value: 78},
      {label: 'Cost efficiency', value: 85}
    ],
    linkLabel: 'How the score is calculated, including every weight, threshold and exception applied to it',
    href: '#score-method'
  }
};

export const BelowTarget = {
  args: {
    score: 64,
    delta: {value: -4, format: 'integer'},
    status: {tone: 'warning', label: 'Below target'},
    subscores: [
      {label: 'Reliability', value: 94},
      {label: 'Resolution', value: 58},
      {label: 'Engagement', value: 62},
      {label: 'Cost efficiency', value: 79}
    ]
  }
};
