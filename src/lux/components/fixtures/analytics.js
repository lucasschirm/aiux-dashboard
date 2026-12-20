// Analytics board data in the analytics-template `data` shape, copied from
// docs/design/canvas/Analytics.dc.html (script renderVals and markup) and the
// shared summary and table fixtures. English, as the board shows it. Stories only;
// excluded from the build.
import {AGENT_COLUMNS, AGENT_FOOTER, AGENT_ROWS, TOOL_COLUMNS, TOOL_ROWS} from './tables.js';

// Board rule: error rate above 5% is an error badge, above 1% a warning, otherwise neutral.
const rateTone = (rate) => (rate > 0.05 ? 'error' : rate > 0.01 ? 'warning' : 'neutral');
const ratePercent = (rate) => `${(rate * 100).toFixed(1)}%`;
const TOOL_RATE_BADGES = Object.fromEntries(
  TOOL_ROWS.map((row) => [ratePercent(row.rate), {tone: rateTone(row.rate), label: ratePercent(row.rate)}])
);
const TOOL_COLUMNS_BADGED = TOOL_COLUMNS.map((column) =>
  column.key === 'rate' ? {...column, type: 'badge', badgeMap: TOOL_RATE_BADGES} : column
);
const TOOL_ROWS_BADGED = TOOL_ROWS.map((row) => ({...row, rate: ratePercent(row.rate)}));
import {ANSWER_SOURCES, CASE_OUTCOME_LEVELS} from './summaries.js';

const SOURCE_COLUMNS = [
  {key: 'name', label: 'Source', type: 'text', rowHeader: true},
  {key: 'q', label: 'Questions', type: 'number', format: 'integer', align: 'end'},
  {key: 'share', label: 'Share', type: 'text', align: 'end'},
  {key: 'res', label: 'Resolved', type: 'text', align: 'end', badgeKey: 'resTag', badgeMap: {best: {tone: 'success', label: 'best'}}},
  {key: 'cc', label: 'Create case', type: 'text', align: 'end', badgeKey: 'ccTag', badgeMap: {top: {tone: 'warning', label: 'top'}}},
  {key: 'nr', label: 'Not resolved', type: 'text', align: 'end'},
  {key: 'na', label: 'No action', type: 'text', align: 'end'}
];

const SOURCE_ROWS = [
  {id: 'similar', name: 'Similar issue', q: 302, share: '40%', res: '34%', resTag: '', cc: '4%', ccTag: '', nr: '0%', na: '62%'},
  {id: 'knowledge', name: 'Knowledge articles', q: 250, share: '33%', res: '36%', resTag: 'best', cc: '5%', ccTag: 'top', nr: '0%', na: '59%'},
  {id: 'additional', name: 'Additional sources', q: 181, share: '24%', res: '32%', resTag: '', cc: '2%', ccTag: '', nr: '8%', na: '59%'},
  {id: 'none', name: 'No answer', q: 16, share: '2%', res: '—', resTag: '', cc: '56%*', ccTag: '', nr: '—', na: '—'}
];

const RATE_HELP = 'Rates use answered questions as the denominator.';

const TOPIC_PERIOD = 'Applied period (UTC): 2026-11-21 00:00 to 2026-12-19 00:00 (end exclusive)';

const PRESETS = [
  {id: 'last-7', label: 'Last 7 days', payload: {start: '2026-12-12', end: '2026-12-18'}},
  {id: 'last-14', label: 'Last 14 days', payload: {start: '2026-12-05', end: '2026-12-18'}},
  {id: 'last-28', label: 'Last 28 days', payload: {start: '2026-11-21', end: '2026-12-18'}},
  {id: 'last-90', label: 'Last 90 days', payload: {start: '2026-09-20', end: '2026-12-18'}}
];

export const ANALYTICS = {
  activeTab: 'overview',
  header: {
    breadcrumbs: [{label: 'Overview', href: '#overview'}, {label: 'Insights'}, {label: 'Analytics'}],
    heading: 'Conversation analytics',
    lead: 'Conversations, agent activity, tool performance and user outcomes for the selected cohort.',
    caption: 'Data through Dec 18, 2026, 4:34 PM',
    badges: [
      {tone: 'neutral', label: 'How it works', icon: 'circle-question', href: '#how-it-works'},
      {tone: 'warning', label: 'Data quality: 2 notices', href: '#logs'}
    ]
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
          {value: 'internal', label: 'Internal'},
          {value: 'external', label: 'External'},
          {value: 'unknown', label: 'Unknown cohort'}
        ]
      }
    ],
    compare: null,
    refreshLabel: 'Refresh',
    appliedCount: 0,
    periodText: TOPIC_PERIOD
  },
  tabs: [
    {id: 'overview', label: 'Overview'},
    {id: 'agents', label: 'Agents', count: 6},
    {id: 'tools', label: 'Tools', count: 7},
    {id: 'conversations', label: 'Conversations'},
    {id: 'quality', label: 'Quality'}
  ],
  overview: {
    engagement: {
      state: 'ready',
      items: [
        {label: 'Users active in chat', value: 39, format: 'integer', sub: 'Distinct users in the loaded cohort'},
        {label: 'Started flow 1 (resolve)', value: 693, format: 'integer', sub: 'Resolution Retriever · 30 users'},
        {label: 'Started flow 2 (case)', value: 1129, format: 'integer', sub: 'MyNow Hub CX Agent · 30 users'},
        {label: 'Asked a question', value: 39, format: 'integer', sub: 'Users with a run by either agent'}
      ]
    },
    flow1: {
      heading: 'Flow 1 · Resolve an issue',
      note: 'Rates use answered questions as the denominator',
      tiles: [
        {label: 'Questions asked', valueText: '749', sub: '733 answered · 30 users', accent: '', help: {heading: 'Questions asked', body: RATE_HELP}},
        {label: 'Resolved', valueText: '34%', valueTone: 'success', sub: '“This resolved my issue”', accent: 'success', help: {heading: 'Resolved', body: RATE_HELP}},
        {label: 'Create a case', valueText: '4%', valueTone: 'warning', sub: 'Clicked after an answer', accent: 'warning', help: {heading: 'Create a case', body: RATE_HELP}},
        {label: 'Not resolved', valueText: '2%', sub: '“This didn’t resolve my issue”', accent: '', help: {heading: 'Not resolved', body: RATE_HELP}},
        {label: 'No action', valueText: '60%', sub: 'No button choice · 80 typed instead', accent: '', help: {heading: 'No action', body: RATE_HELP}}
      ]
    },
    sources: {
      state: 'ready',
      ...ANSWER_SOURCES,
      table: {caption: 'Answer sources by outcome', columns: SOURCE_COLUMNS, rows: SOURCE_ROWS},
      note: 'best: highest resolved rate · top: highest create-a-case rate · * For no answer: share of questions where the Create a case button was shown.'
    },
    flow2: {
      heading: 'Flow 2 · Manage my case',
      link: {label: 'About case journeys', href: '#case-journeys'},
      selectedTopic: 'overview',
      topics: [
        {id: 'overview', eyebrow: 'Topic 1', label: 'Case overview', count: 1022, unit: 'conversations'},
        {id: 'awaiting', eyebrow: 'Topic 2', label: 'Awaiting information', count: 0, unit: 'conversations'},
        {id: 'solution', eyebrow: 'Topic 3', label: 'Solution response', count: 26, unit: 'conversations'},
        {id: 'link', eyebrow: 'Topic 4', label: 'Link instance', count: 30, unit: 'conversations'},
        {id: 'watch', eyebrow: 'Topic 5', label: 'Watchlist', count: 35, unit: 'conversations'}
      ],
      panels: {
        overview: {
          kind: 'levels',
          title: 'Case overview outcomes',
          description: 'Each lookup conversation lands in exactly one box, based on how far the user got.',
          levels: CASE_OUTCOME_LEVELS
        },
        awaiting: {
          kind: 'empty',
          title: 'Awaiting information funnel',
          description: 'Conversations where the case was waiting on the user.',
          empty: {
            heading: 'No conversations for this topic',
            body: 'Nothing matched in the selected period. Try a longer timeframe or all users.',
            actionLabel: 'Use last 90 days'
          }
        },
        solution: {
          kind: 'funnels',
          title: 'Solution proposed funnels',
          description: 'Accept and reject paths, each starting from conversations where a solution was proposed.',
          funnels: [
            {
              title: 'Accept',
              steps: [
                {label: 'Solution proposed', value: 26},
                {label: 'Opened case', value: 21},
                {label: 'Clicked accept', value: 12},
                {label: 'Change applied', value: 11}
              ]
            },
            {
              title: 'Reject',
              steps: [
                {label: 'Solution proposed', value: 26},
                {label: 'Opened case', value: 21},
                {label: 'Clicked reject', value: 5},
                {label: 'Comment posted', value: 3}
              ]
            }
          ]
        },
        link: {
          kind: 'funnels',
          title: 'Link instance funnel',
          description: 'From the recorded topic to a verified change.',
          funnels: [
            {
              title: 'Link instance',
              steps: [
                {label: 'Topic recorded', value: 30},
                {label: 'Action offered', value: 24},
                {label: 'Action clicked', value: 15},
                {label: 'Change applied', value: 13}
              ]
            },
            {
              title: 'Outcome verification',
              showDrop: false,
              steps: [
                {label: 'Change attempts', value: 15},
                {label: 'Applied', value: 13},
                {label: 'Not applied', value: 1},
                {label: 'Unverified', value: 1}
              ]
            }
          ]
        },
        watch: {
          kind: 'funnels',
          title: 'Watchlist funnel',
          description: 'From the recorded topic to a verified change.',
          funnels: [
            {
              title: 'Update watchlist',
              steps: [
                {label: 'Topic recorded', value: 35},
                {label: 'Action offered', value: 31},
                {label: 'Action clicked', value: 22},
                {label: 'Change applied', value: 20}
              ]
            },
            {
              title: 'Outcome verification',
              showDrop: false,
              steps: [
                {label: 'Change attempts', value: 22},
                {label: 'Applied', value: 20},
                {label: 'Not applied', value: 1},
                {label: 'Unverified', value: 1}
              ]
            }
          ]
        }
      }
    }
  },
  agents: {
    state: 'ready',
    heading: 'Agent performance',
    description: '1,822 distinct conversations. Agent counts overlap and must not be summed.',
    toolbar: {
      search: {label: 'Search agents', placeholder: 'Search agents', value: ''},
      selects: [
        {
          name: 'execution',
          label: 'Show',
          value: 'all',
          options: [
            {value: 'all', label: 'All agents'},
            {value: 'failed', label: 'With failed runs'},
            {value: 'unknown', label: 'With unknown statuses'}
          ]
        },
        {
          name: 'sort',
          label: 'Sort',
          value: 'runs',
          options: [
            {value: 'runs', label: 'Sort: Runs'},
            {value: 'failed', label: 'Sort: Failed runs'},
            {value: 'median', label: 'Sort: Median duration'}
          ]
        }
      ]
    },
    columns: AGENT_COLUMNS,
    rows: AGENT_ROWS,
    footer: AGENT_FOOTER
  },
  tools: {
    state: 'ready',
    notice: {
      type: 'info',
      title: '5,192 tool executions in this cohort',
      message: '412 of them ran in shared or no-run plans. Tool metrics are linked to plans, so totals per agent must not be summed.'
    },
    heading: 'Tool health',
    toolbar: {search: {label: 'Search tools', placeholder: 'Search tools or errors', value: ''}},
    columns: TOOL_COLUMNS_BADGED,
    rows: TOOL_ROWS_BADGED
  },
  conversations: {
    heading: 'Conversations open in Records',
    body: 'This tab uses the shared Records list with your period, cohort and agent focus already applied, so filters, saved views and export behave the same everywhere.',
    cta: {label: 'Open Records', href: '#records'}
  },
  quality: {
    heading: 'Quality reviews and monitors',
    body: 'Queue conversations for human review and set threshold monitors (for example, tool error rate ≥ 5%). This uses the Admin CRUD pattern: a form drawer, a records table and a manual Evaluate now action.',
    cta: {label: 'See the CRUD pattern', href: '#admin'}
  }
};
