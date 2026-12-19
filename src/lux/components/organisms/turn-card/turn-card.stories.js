import {json} from '@playbook/story';
import './turn-card.js';
import {TURNS} from '../../fixtures/content.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-turn-card';

// The turn is a JSON attribute, so the story passes the whole object.
const render = ({turn}) => `<${TAG} turn="${json(turn)}"></${TAG}>`;

const [FIRST, SECOND] = TURNS;

export default {
  title: 'Components/Organisms/Turn Card',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {turn: FIRST},
  render
};

export const Default = {};

export const Empty = {
  args: {
    turn: {n: 1, input: '', time: '', agent: '', stepsText: '', open: true, steps: [], output: '', options: [], scores: []}
  }
};

export const LongText = {
  args: {
    turn: {
      ...FIRST,
      input:
        'I have been trying to get onto the corporate VPN from my home network since Monday and every attempt times out after the password prompt, even after I reset the client and the token',
      agent: 'Resolution Retriever for the Global Customer Support and Field Operations knowledge sources',
      steps: FIRST.steps.map((step) => ({...step, label: `${step.label} for the ranked knowledge sources of the selected region`})),
      output:
        'Here are a few things to check for VPN access, starting with the token expiry time on the device and the network profile that the client is using for the connection. Did this resolve your issue?',
      options: ['This resolved my issue and I would like to close the request now', 'Create a case for a human agent to follow up']
    }
  }
};

// A zero duration, a very long one and an empty score list.
export const EdgeValues = {
  args: {
    turn: {
      ...FIRST,
      n: 12,
      stepsText: '3 steps · 2h 00m',
      steps: [
        {label: 'Instant step', status: 'success', ms: 0},
        {label: 'Slow step', status: 'success', ms: 7200000},
        {label: 'Missing timing', status: 'success', ms: null}
      ],
      scores: []
    }
  }
};

export const Collapsed = {
  args: {turn: SECOND}
};

export const WithFailure = {
  args: {
    turn: {...FIRST, scores: [...FIRST.scores, {label: 'Tool failed', tone: 'error'}]}
  }
};
