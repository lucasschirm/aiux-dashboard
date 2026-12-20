// Overview board data in the overview-template `data` shape, copied from
// docs/design/canvas/Overview.dc.html (script renderVals) and the summary and
// chart fixtures. English, as the board shows it. Stories only; excluded from the build.
import {
  OVERVIEW_CONVERSIONS,
  OVERVIEW_DATES,
  OVERVIEW_FAILED,
  OVERVIEW_RATES,
  OVERVIEW_RUNS,
  OVERVIEW_TABLE_COLUMNS,
  OVERVIEW_TABLE_ROWS
} from './charts.js';
import {HEALTH, MODEL_COST, MODEL_COST_NOTE, QUESTION_OUTCOMES} from './summaries.js';

// Overview R3 "Technical" durations per day, seconds (median run duration sparkline).
const DURATIONS = [6.1, 6.3, 6.2, 6.6, 6.4, 6.0, 6.2, 6.5, 6.9, 6.7, 6.4, 6.6, 6.3, 6.2, 6.6, 7.1, 6.9, 6.8, 6.7, 6.4, 6.5, 6.9, 7.2, 7.0, 7.4, 6.9, 6.6, 6.8];

const HELP = (label) => ({heading: label, body: 'Calculated for the selected period.', linkLabel: 'How this is calculated', href: '#method'});

const PRESETS = [
  {id: 'last-7', label: 'Last 7 days', payload: {start: '2026-12-12', end: '2026-12-18'}},
  {id: 'last-14', label: 'Last 14 days', payload: {start: '2026-12-05', end: '2026-12-18'}},
  {id: 'last-28', label: 'Last 28 days', payload: {start: '2026-11-21', end: '2026-12-18'}},
  {id: 'last-60', label: 'Last 60 days', payload: {start: '2026-10-20', end: '2026-12-18'}},
  {id: 'last-90', label: 'Last 90 days', payload: {start: '2026-09-20', end: '2026-12-18'}}
];

export const OVERVIEW_PRESETS = PRESETS;

export const OVERVIEW = {
  header: {
    eyebrow: 'Workspace',
    heading: 'Overview',
    lead: 'How conversations, agents and outcomes are trending. Every number links to the records behind it.',
    caption: 'Data through Dec 18, 2026, 4:34 PM',
    status: {tone: 'warning', label: 'Analytics delayed · View details', href: '#logs'}
  },
  filters: {
    range: {start: '2026-11-21', end: '2026-12-18', dynamicTimeRange: 'last-28'},
    presets: PRESETS,
    selects: [
      {
        id: 'cohort',
        label: 'Users',
        value: 'all',
        options: [
          {value: 'all', label: 'All users'},
          {value: 'internal', label: 'Internal users'},
          {value: 'external', label: 'External users'},
          {value: 'unknown', label: 'Unknown cohort'}
        ]
      }
    ],
    compare: true,
    compareLabel: 'Compare to previous period',
    refreshLabel: 'Refresh data',
    appliedCount: 0,
    status: '',
    periodText: 'Selected: Nov 21 – Dec 18, 2026 (UTC), compared with Oct 24 – Nov 20.'
  },
  kpis: {
    state: 'ready',
    items: [
      {
        label: 'Conversations',
        value: 1822,
        format: 'integer',
        delta: {value: 0.084, format: 'percent', direction: 'up', sentiment: 'good', comparison: 'Compared with the previous 28 days'},
        sub: '39 active users',
        trend: OVERVIEW_CONVERSIONS,
        trendTone: 'series-1',
        link: {label: 'Records', href: '#records'},
        help: HELP('Conversations')
      },
      {
        label: 'Agent runs started',
        value: 2415,
        format: 'integer',
        delta: {value: 0.051, format: 'percent', direction: 'up', sentiment: 'good', comparison: 'Compared with the previous 28 days'},
        sub: '2,301 completed',
        trend: OVERVIEW_RUNS,
        trendTone: 'series-1',
        link: {label: 'Records', href: '#records'},
        help: HELP('Agent runs started')
      },
      {
        label: 'Technical failure rate',
        value: 0.032,
        format: 'percent',
        delta: {value: 0.6, format: 'points', direction: 'down', sentiment: 'good', comparison: 'Compared with the previous 28 days'},
        sub: '77 failed or timed out',
        trend: OVERVIEW_RATES.map((rate) => rate * 100),
        trendTone: 'critical',
        link: {label: 'Records', href: '#records'},
        help: HELP('Technical failure rate')
      },
      {
        label: 'Median run duration',
        value: 6800,
        format: 'duration',
        delta: {value: 400, format: 'duration', valueText: '0.4 s', direction: 'up', sentiment: 'bad', comparison: 'Compared with the previous 28 days'},
        sub: 'p95 18.2 s',
        trend: DURATIONS,
        trendTone: 'series-7',
        link: {label: 'Records', href: '#records'},
        help: HELP('Median run duration')
      }
    ]
  },
  trend: {
    state: 'ready',
    heading: 'Agent runs per day',
    description: 'Technical failures shown below on their own scale',
    view: 'chart',
    label: 'Agent runs per day',
    legend: [
      {label: 'Agent runs', color: 'var(--dbp-series-1)'},
      {label: 'Technical failures', color: 'var(--dbp-status-critical)'}
    ],
    average: true,
    dates: OVERVIEW_DATES,
    series: [{label: 'Agent runs', values: OVERVIEW_RUNS, tone: 'series-1', area: true}],
    strip: {label: 'Fail', values: OVERVIEW_FAILED, tone: 'error', valueLabel: 'Failures'},
    yMax: 140,
    table: {caption: 'Agent runs and failures per day', columns: OVERVIEW_TABLE_COLUMNS, rows: OVERVIEW_TABLE_ROWS}
  },
  health: {state: 'ready', ...HEALTH},
  summaries: {
    topAgents: {
      state: 'ready',
      heading: 'Top agents',
      description: 'conversations · counts overlap, don’t sum',
      items: [
        {label: 'MyNow Hub CX Agent', value: 1129},
        {label: 'Resolution Retriever', value: 693},
        {label: 'Case Summarizer', value: 214},
        {label: 'Knowledge Finder', value: 156},
        {label: 'Survey Agent', value: 88},
        {label: 'Triage Agent', value: 64}
      ],
      link: {label: 'All 6 agents', href: '#analytics'}
    },
    modelCost: {state: 'ready', ...MODEL_COST, note: MODEL_COST_NOTE},
    outcomes: {state: 'ready', ...QUESTION_OUTCOMES}
  },
  attention: {
    state: 'ready',
    heading: 'Needs attention',
    badge: {tone: 'error', label: '4 open'},
    emptyText: 'Nothing needs attention',
    items: [
      {
        id: 'tool-error',
        title: 'Tool error rate 7.4% on “GSDR AI search tool”',
        meta: 'Above the 5% monitor threshold for 2 days · 41 of 556 executions',
        icon: {name: 'lightning', tone: 'error'},
        action: {label: 'Investigate', href: '#tools'}
      },
      {
        id: 'snapshot',
        title: 'Analytics snapshot is 14 minutes behind',
        meta: 'Numbers stay visible; the newest conversations may be missing',
        icon: {name: 'clock', tone: 'warning'},
        action: {label: 'Details', href: '#logs'}
      },
      {
        id: 'intent',
        title: 'Intent matching unavailable for 3 users',
        meta: 'Cards are still ranked, without intent signals',
        icon: {name: 'user', tone: 'warning'},
        action: {label: 'Open feed', href: '#feed'}
      },
      {
        id: 'widgets',
        title: '2 widgets were never shown in 28 days',
        meta: '“Welcome tour” and “Renew subscription”',
        icon: {name: 'circle-info', tone: 'info'},
        action: {label: 'Leaderboard', href: '#leaderboard'}
      }
    ]
  },
  recent: {
    state: 'ready',
    heading: 'Recent conversations',
    link: {label: 'View all', href: '#records'},
    emptyText: 'No conversations yet',
    items: [
      {id: 'c1', title: 'vpn access issue', href: '#c1', meta: 'onecx_user018 · Resolution Retriever', time: '2026-12-18T06:41:00Z', badge: {tone: 'info', label: 'Open'}},
      {id: 'c2', title: 'Show me list of cases', href: '#c2', meta: 'onecx_user001 · MyNow Hub CX Agent', time: '2026-12-17T14:57:00Z', badge: {tone: 'info', label: 'Open'}},
      {id: 'c3', title: 'Update case CS9775757', href: '#c3', meta: 'onecx_user001 · MyNow Hub CX Agent', time: '2026-12-17T14:37:00Z', badge: {tone: 'success', label: 'Resolved'}},
      {id: 'c4', title: 'show me onecx user013 cases', href: '#c4', meta: 'onecx_user014 · MyNow Hub CX Agent', time: '2026-12-14T19:15:00Z', badge: {tone: 'error', label: 'Failed'}},
      {id: 'c5', title: 'Plugin activation fails with an error, how do I fix it?', href: '#c5', meta: 'onecx_user003 · Resolution Retriever', time: '2026-12-15T07:30:00Z', badge: {tone: 'success', label: 'Resolved'}}
    ]
  }
};
