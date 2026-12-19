import {json} from '@playbook/story';
import './scoring-guide.js';
import {SCORING_SIMULATOR, SCORING_STEPS, SCORING_PRIORITIES} from '../../fixtures/content.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-scoring-guide';

// Attributes map one-to-one to the component's properties (JSON for arrays and objects).
const render = ({steps, simulator}) => `<${TAG} steps="${json(steps)}" simulator="${json(simulator)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Scoring Guide',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {steps: SCORING_STEPS, simulator: SCORING_SIMULATOR},
  render
};

export const Default = {};

export const Empty = {
  args: {steps: [], simulator: null}
};

export const LongText = {
  args: {
    steps: SCORING_STEPS.map((step) => ({
      ...step,
      title: `${step.title} for every candidate in the ranked feed of the selected audience and region`,
      description: `${step.description}, measured again each time a card is shown to the user and recorded in the scoring log`
    })),
    simulator: {
      ...SCORING_SIMULATOR,
      priorities: SCORING_PRIORITIES.map((p) => ({...p, label: `${p.label}, set by the content owner for this audience`}))
    }
  }
};

// Out-of-range inputs are clamped: days above the maximum, exposures below zero.
export const EdgeValues = {
  args: {simulator: {...SCORING_SIMULATOR, priority: 'P5', days: 99, exposures: -4}}
};

export const HighFatigue = {
  args: {simulator: {...SCORING_SIMULATOR, priority: 'P4', days: 14, exposures: 8}}
};

// Importance 8 or more, or time sensitivity 8 or more, is exempt from fatigue.
export const Exempt = {
  args: {simulator: {...SCORING_SIMULATOR, priority: 'P1', days: 3, exposures: 12}}
};
