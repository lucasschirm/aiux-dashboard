import {attr, json} from '@playbook/story';
import './tag-input.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-tag-input';

const tags = ({label, value, suggestions, placeholder, max, required, error, hint}) =>
  `<${TAG} label="${attr(label)}" value="${json(value)}" suggestions="${json(suggestions)}" placeholder="${attr(placeholder)}" max="${attr(max)}"` +
  `${required ? ' required' : ''}${error ? ` error="${attr(error)}"` : ''}${hint ? ` hint="${attr(hint)}"` : ''}></${TAG}>`;

const INTENTS = ['resume_course', 'credits_expiry', 'exam_booking', 'case_status', 'network_access'];

export default {
  title: 'Components/Molecules/Tag Input',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Intents',
    value: ['resume_course'],
    suggestions: INTENTS,
    placeholder: 'Search intents…',
    max: 0
  },
  render: tags
};

export const Default = {};

// Opens the suggestion list when the story loads.
export const WithSuggestions = {
  args: {value: ['resume_course']},
  play: async ({canvasElement}) => {
    const host = canvasElement.querySelector(TAG);
    await host.updateComplete;
    const input = host.renderRoot.querySelector('input');
    input.focus();
    input.dispatchEvent(new Event('input', {bubbles: true}));
    await host.updateComplete;
  }
};

export const Empty = {args: {value: [], placeholder: 'Search intents…'}};

// Required: the label shows the asterisk and the input is aria-required. The hint is described by the input.
export const Required = {args: {required: true, hint: 'Pick one or more intents.'}};

// Required and empty after a submit attempt: the error is announced and the input is aria-invalid.
export const WithError = {args: {value: [], required: true, error: 'Intents is required', hint: 'Pick one or more intents.'}};

export const AtMax = {args: {value: ['resume_course', 'credits_expiry'], max: 2}};

export const LongText = {
  args: {
    label: 'Intents that match learners who asked about credits expiring across regional programmes',
    value: [
      'resume_course_after_a_long_break_in_enrolment_for_regional_programmes',
      'credits_expiry_notice_for_learners_in_eu_regions'
    ],
    suggestions: []
  }
};
