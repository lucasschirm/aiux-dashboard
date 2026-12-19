import {attr, json} from '@playbook/story';
import './outcome-levels.js';
import {CASE_OUTCOME_LEVELS} from '../../fixtures/summaries.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-outcome-levels';

const render = ({levels, emptyText}) =>
  `<${TAG} levels="${json(levels)}" empty-text="${attr(emptyText)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Outcome Levels',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {levels: CASE_OUTCOME_LEVELS, emptyText: ''},
  render
};

export const Default = {};

export const Empty = {
  args: {levels: [], emptyText: 'No conversations reached this topic in the selected period.'}
};

// Degenerate numbers: zero counts, a ratio above 1, a missing value and a huge count.
export const EdgeValues = {
  args: {
    levels: [
      {boxes: [{label: 'Zero share', description: 'No conversations', value: 0, pct: 0, tone: 'success'}]},
      {
        boxes: [
          {label: 'Missing count', description: 'No value recorded', value: null, pct: null, tone: 'warning'},
          {label: 'Huge count', description: 'Above one million', value: 1000000, pct: 1.2, tone: 'success'}
        ]
      }
    ]
  }
};

export const LongText = {
  args: {
    levels: [
      {
        boxes: [
          {
            label: 'Summarized and redirected to the self-service portal after the user asked for a case',
            description: 'Both outcomes happened in one conversation, in any order, and every step is counted once',
            value: 3,
            pct: 0.003,
            tone: 'success'
          }
        ]
      }
    ]
  }
};
