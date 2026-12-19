import {attr, json} from '@playbook/story';
import './record-summary.js';
import {RECORD_HEADER} from '../../fixtures/summaries.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-record-summary';

// Attributes map one-to-one to the component's properties (kebab-case for camelCase names).
const render = ({heading, meta, copyValue, copyLabel, chips, stats}) =>
  `<${TAG} heading="${attr(heading)}" meta="${attr(meta)}" copy-value="${attr(copyValue)}" copy-label="${attr(copyLabel)}" chips="${json(chips)}" stats="${json(stats)}"></${TAG}>`;

export default {
  title: 'Components/Organisms/Record Summary',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {...RECORD_HEADER},
  render
};

export const Default = {};

export const Empty = {
  args: {heading: '', meta: '', copyValue: '', copyLabel: '', chips: [], stats: []}
};

// Degenerate numbers: a missing value, a huge count and a negative count in the stats strip.
export const EdgeValues = {
  args: {
    stats: [
      {label: 'Duration', value: null},
      {label: 'Messages', value: 1234567, format: 'integer'},
      {label: 'Errors', value: -3, format: 'integer', tone: 'error'},
      {label: 'Steps', valueText: '0'}
    ]
  }
};

export const LongText = {
  args: {
    heading: 'Newly onboarded user unable to log in to the support portal after the identity provider migration',
    meta: 'onecx_user018@example.com · Dec 18, 2026, 6:40 AM – 6:41 AM · Resolution Retriever and MyNow Hub CX Agent',
    copyLabel: 'conversation sys_id for the complete trace of every turn in this record'
  }
};
