import {json} from '@playbook/story';
import './overview-template.js';
import {OVERVIEW} from '../../fixtures/overview.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-overview-template';

// Deep copy so a story can change one section without touching the fixture.
const clone = (value) => JSON.parse(JSON.stringify(value));

// Sets the state of every section that takes one (kpis, trend, health and the lists).
function withStates(state, {sections = ['kpis', 'trend', 'health', 'topAgents', 'modelCost', 'outcomes', 'attention', 'recent']} = {}) {
  const data = clone(OVERVIEW);
  for (const name of sections) {
    if (name === 'kpis') data.kpis.state = state;
    else if (name === 'topAgents' || name === 'modelCost' || name === 'outcomes') data.summaries[name].state = state;
    else data[name].state = state;
  }
  return data;
}

const LONG = 'Tool error rate 7.4% on “GSDR AI search tool”, a very long tool name that keeps going across several lines of text to check wrapping';

const render = (data) => `<${TAG} data="${json(data)}"></${TAG}>`;

export default {
  title: 'Components/Templates/Overview Template',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  args: {data: OVERVIEW},
  render: ({data}) => render(data)
};

export const Default = {};

export const Loading = {
  args: {data: withStates('loading')}
};

// Every list and summary is empty; the KPI values are missing, so they show an em dash.
export const Empty = {
  args: {
    data: (() => {
      const data = clone(OVERVIEW);
      data.kpis.items = data.kpis.items.map((kpi) => ({...kpi, value: null, delta: null, trend: [], sub: '', link: null}));
      data.trend = {...data.trend, state: 'empty', dates: [], series: [], table: {...data.trend.table, rows: []}};
      data.health = {...data.health, state: 'empty', score: null, delta: null, subscores: []};
      data.summaries.topAgents = {...data.summaries.topAgents, state: 'empty', items: []};
      // The summary cards show the empty view, with their totals, notes and badges cleared.
      for (const name of ['modelCost', 'outcomes']) {
        data.summaries[name] = {...data.summaries[name], state: 'empty', segments: [], total: null, note: null, badge: null};
      }
      data.attention = {...data.attention, items: [], badge: null};
      data.recent = {...data.recent, state: 'empty', items: []};
      return data;
    })()
  }
};

// Only the trend section errors; the KPIs, health, summaries and lists render.
export const Error = {
  args: {
    data: (() => {
      const data = clone(OVERVIEW);
      data.trend = {...data.trend, state: 'error'};
      return data;
    })()
  }
};

export const LongText = {
  args: {
    data: (() => {
      const data = clone(OVERVIEW);
      data.header.heading = 'Overview of every conversation, agent and outcome across the whole workspace';
      data.header.lead = `${data.header.lead} ${data.header.lead}`;
      data.attention.items = data.attention.items.map((item) => ({...item, title: LONG}));
      data.recent.items = data.recent.items.map((item) => ({...item, title: `${item.title} ${item.title}`, meta: `${item.meta} · Extra long user and agent label`}));
      data.kpis.items[0] = {...data.kpis.items[0], label: 'Conversations started by every user in every connected cohort'};
      return data;
    })()
  }
};

// The freshness is out of date: the header shows the warning and the trend keeps its last values.
export const Stale = {
  args: {
    data: (() => {
      const data = clone(OVERVIEW);
      data.header.status = {tone: 'warning', label: 'Analytics snapshot 3 hours old · View details', href: '#logs'};
      data.trend = {...data.trend, state: 'stale', stateMessage: 'Showing the last successful snapshot.'};
      data.health = {...data.health, state: 'stale'};
      return data;
    })()
  }
};
