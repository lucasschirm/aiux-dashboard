import {attr, json} from '@playbook/story';
import './kpi-tile.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-kpi-tile';

const tile = (a) =>
  `<${TAG} label="${attr(a.label)}" value="${attr(a.value ?? '')}" format="${attr(a.format)}" value-text="${attr(a.valueText)}" value-tone="${attr(a.valueTone)}" sub="${attr(a.sub)}" visual="${attr(a.visual)}" trend-tone="${attr(a.trendTone)}" trend="${json(a.trend)}" delta="${json(a.delta)}" link="${json(a.link)}" help="${json(a.help)}" target="${json(a.target)}" score="${json(a.score)}" segments="${json(a.segments)}" comparison="${json(a.comparison)}" accent="${attr(a.accent)}" size="${attr(a.size)}" state="${attr(a.state)}"></${TAG}>`;

const TRACKER = Array.from({length: 30}, (_, i) => {
  if (i === 7 || i === 19) return {tone: 'warning', title: `Day ${i + 1}: degraded`};
  if (i === 24) return {tone: 'error', title: `Day ${i + 1}: outage`};
  return {tone: 'success', title: `Day ${i + 1}: ok`};
});

const base = {
  label: 'Conversations',
  value: 1822,
  format: 'number',
  valueText: '',
  valueTone: '',
  sub: 'vs previous 28 days · 39 active users',
  visual: 'none',
  trend: [],
  trendTone: '',
  delta: null,
  link: {label: 'Records', href: '#records'},
  help: null,
  target: null,
  score: null,
  segments: [],
  comparison: null,
  accent: '',
  size: 'default',
  state: 'ready'
};

export default {
  title: 'Components/Molecules/KPI Tile',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: base,
  render: tile
};

export const Plain = {args: {delta: null}};

export const Delta = {
  args: {
    delta: {value: 0.084, format: 'percent', direction: 'up', sentiment: 'good', comparison: 'Compared with the previous 28 days'}
  }
};

export const Sparkline = {
  args: {
    label: 'Agent runs',
    value: 2415,
    visual: 'sparkline',
    trend: [12, 14, 13, 18, 22, 21, 26, 25, 31, 30, 34, 38],
    sub: '28 days · hover shows daily values',
    link: null
  }
};

export const Target = {
  args: {
    label: 'Resolved rate',
    value: 0.34,
    format: 'percent',
    visual: 'target',
    target: {value: 34, max: 100, target: 40, label: 'Target 40%', valueText: '34%'},
    sub: '6 pt below target',
    link: null
  }
};

export const Score = {
  args: {
    label: 'Health score',
    value: null,
    format: 'integer',
    visual: 'score',
    score: {value: 82, caption: 'Weighted from four signals'},
    sub: 'Target 80',
    link: null
  }
};

export const Tracker = {
  args: {
    label: 'Feed availability',
    value: 0.992,
    format: 'percent',
    visual: 'tracker',
    segments: TRACKER,
    sub: 'Last 30 days · 2 degraded · 1 outage',
    link: null
  }
};

export const Comparison = {
  args: {
    label: 'Model cost (estimate)',
    value: 184.2,
    format: 'currency',
    visual: 'comparison',
    comparison: {current: 184.2, previous: 161.5, currentLabel: 'This period', previousLabel: 'Previous', format: 'currency'},
    sub: 'Estimated from token usage, not billed spend',
    link: null
  }
};

export const Compact = {
  args: {
    label: 'Open cases',
    value: 37,
    size: 'compact',
    sub: 'Updated 5 min ago',
    link: null
  }
};

export const Accent = {
  args: {
    label: 'Topic 1 · Billing',
    value: 412,
    accent: 'primary',
    delta: {value: -0.03, format: 'percent', direction: 'down', sentiment: 'bad'},
    link: null
  }
};

export const WithHelp = {
  args: {
    label: 'Resolved rate',
    value: 0.34,
    format: 'percent',
    sub: 'resolved click rate',
    help: {
      heading: 'Resolved rate',
      body: 'Resolved clicks divided by answered questions. Conversations without an answer are excluded.',
      linkLabel: 'Open the glossary',
      href: '#glossary'
    },
  }
};

export const Loading = {args: {label: 'Conversations', state: 'loading', visual: 'sparkline', trend: [1, 2, 3]}};

export const Error = {args: {label: 'Conversations', state: 'error', delta: null}};

export const Empty = {
  args: {
    label: 'Resolved rate',
    value: null,
    format: 'percent',
    sub: 'No answered questions in this period',
    link: null
  }
};

export const EdgeValues = {
  args: {
    label: 'Net change',
    value: 1250000,
    format: 'number',
    delta: {value: 0, format: 'percent', direction: 'flat', sentiment: 'neutral'},
    visual: 'target',
    target: {value: -5, max: 0, target: 0, label: 'Zero is the target'},
    sub: 'Zero total and negative values stay finite',
    link: null
  }
};

export const LongText = {
  args: {
    label: 'Conversations resolved by each agent across every region and every topic in the selected cohort',
    value: 'Supercalifragilisticexpialidocious-value-with-no-spaces',
    sub: 'Counts are grouped by the agent that handled the final turn, and a conversation that moved between agents is counted once for each of them.',
    link: {label: 'Open the full breakdown by agent, region and topic for this cohort', href: '#breakdown'}
  }
};
