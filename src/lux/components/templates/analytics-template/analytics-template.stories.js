import {json} from '@playbook/story';
import './analytics-template.js';
import {ANALYTICS} from '../../fixtures/analytics.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-analytics-template';

// Deep copy so a story can change one section without touching the fixture.
const clone = (value) => JSON.parse(JSON.stringify(value));

// Sets the state of the sections that take one. Overview sub-sections live under `overview`.
function withStates(state) {
  const data = clone(ANALYTICS);
  data.overview.engagement.state = state;
  data.overview.flow1.state = state;
  data.overview.sources.state = state;
  data.overview.flow2.state = state;
  data.agents.state = state;
  data.tools.state = state;
  return data;
}

const LONG = 'Triage Agent (shared or historical) with a very long name that keeps going across several lines of text to check wrapping';

const render = (data) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Analytics Template',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  args: {data: ANALYTICS},
  render: ({data}) => render(data)
};

export const Default = {};

export const Loading = {
  args: {data: withStates('loading')}
};

// No rows, tiles, segments or topics; the tabs still render with their labels.
export const Empty = {
  args: {
    data: (() => {
      const data = clone(ANALYTICS);
      // Engagement, Flow 1, Flow 2 and the sources each show an empty view under their heading.
      data.overview.engagement = {...data.overview.engagement, state: 'empty', items: []};
      data.overview.flow1 = {...data.overview.flow1, state: 'empty', tiles: []};
      data.overview.sources = {...data.overview.sources, state: 'empty', segments: [], table: {...data.overview.sources.table, rows: []}};
      data.overview.flow2 = {...data.overview.flow2, state: 'empty', topics: data.overview.flow2.topics.map((topic) => ({...topic, count: 0})), panels: {}};
      data.agents.rows = [];
      data.agents.footer = null;
      data.tools.rows = [];
      data.tools.notice = null;
      return data;
    })()
  }
};

// Only the sources section errors; the engagement, flow and the other tabs render.
export const Error = {
  args: {
    data: (() => {
      const data = clone(ANALYTICS);
      data.overview.sources.state = 'error';
      return data;
    })()
  }
};

export const LongText = {
  args: {
    data: (() => {
      const data = clone(ANALYTICS);
      data.header.heading = 'Conversation analytics for every agent, tool, topic and cohort in the workspace';
      data.header.lead = `${data.header.lead} ${data.header.lead}`;
      data.agents.rows = data.agents.rows.map((row, index) => (index === 5 ? {...row, name: LONG} : row));
      data.tools.rows = data.tools.rows.map((row) => ({...row, err: `${row.err} ${row.err}`}));
      data.overview.flow1.tiles = data.overview.flow1.tiles.map((tile) => ({...tile, label: `${tile.label} for every cohort and period`}));
      return data;
    })()
  }
};

export const AgentsTab = {
  args: {data: {...clone(ANALYTICS), activeTab: 'agents'}}
};

export const ToolsTab = {
  args: {data: {...clone(ANALYTICS), activeTab: 'tools'}}
};

// The solution topic shows its accept and reject funnels.
export const TopicFunnel = {
  args: {
    data: (() => {
      const data = clone(ANALYTICS);
      data.overview.flow2.selectedTopic = 'solution';
      return data;
    })()
  }
};

// The awaiting topic has no conversations: it shows the empty view with its action.
export const TopicEmpty = {
  args: {
    data: (() => {
      const data = clone(ANALYTICS);
      data.overview.flow2.selectedTopic = 'awaiting';
      return data;
    })()
  }
};
