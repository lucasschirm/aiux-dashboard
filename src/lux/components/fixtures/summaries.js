// Summary-card data copied from the design boards (English, as the boards show it).
// Stories import these; the build excludes fixtures/ (aiux.json, .nowpackignore).
// Numbers are raw values (ratios are 0 to 1); the components format them.

// Overview.dc.html R3 "Health score" (renderVals: gaugeDash, subs).
export const HEALTH = {
  heading: 'Health score',
  description: 'Weighted from 4 signals · target 80',
  score: 82,
  delta: {value: 4, format: 'integer'},
  target: 80,
  status: {tone: 'success', label: 'Healthy'},
  subscores: [
    {label: 'Reliability', value: 94},
    {label: 'Resolution', value: 71},
    {label: 'Engagement', value: 78},
    {label: 'Cost efficiency', value: 85}
  ],
  linkLabel: 'How the score is calculated',
  href: '#score-method'
};

// Overview.dc.html R4 "Model cost" (models). Shares are of cost, so the
// guardrail model (no price) has no share and shows an em dash.
export const MODEL_COST = {
  heading: 'Model cost',
  description: 'Estimated from token usage — not billed spend',
  badge: {tone: 'neutral', label: 'Estimate'},
  total: {value: 184.2, format: 'currency', delta: {value: 0.126, format: 'percent', direction: 'up', sentiment: 'bad'}},
  legend: 'table',
  barSize: 'sm',
  segments: [
    {label: 'Large model', value: 121.4, valueText: '$121.40', meta: '3.1M tok', color: 'var(--dbp-series-1)'},
    {label: 'Small model', value: 48.1, valueText: '$48.10', meta: '9.8M tok', color: 'var(--dbp-series-2)'},
    {label: 'Embedding model', value: 14.7, valueText: '$14.70', meta: '12.4M tok', color: 'var(--dbp-series-3)'},
    {label: 'Guardrail model', value: null, valueText: '—', meta: '1.2M tok', color: 'var(--color-border-default)'}
  ]
};

export const MODEL_COST_NOTE = {tone: 'warning', text: '1 model has no configured price, so the total is partial.'};

// Overview.dc.html R4 "Question outcomes" (outcomes): 733 answered questions.
export const QUESTION_OUTCOMES = {
  heading: 'Question outcomes',
  description: '749 questions · 733 answered',
  total: {value: 0.34, format: 'percent', label: 'resolved click rate', tone: 'success'},
  legend: 'grid',
  barSize: 'xl',
  segments: [
    {label: 'Resolved', value: 249, color: 'var(--dbp-series-3)'},
    {label: 'Create a case', value: 29, color: 'var(--dbp-series-4)'},
    {label: 'Not resolved', value: 15, color: 'var(--dbp-series-8)'},
    {label: 'No action', value: 440, color: 'var(--color-border-default)'}
  ]
};

// Analytics.dc.html "Where answers came from" (sources). Shares of 749 questions.
export const ANSWER_SOURCES = {
  heading: 'Where answers came from',
  description: 'Share of questions by answer source',
  legend: 'inline',
  barSize: 'md',
  segments: [
    {label: 'Similar issue', value: 302, color: 'var(--dbp-series-1)'},
    {label: 'Knowledge articles', value: 250, color: 'var(--dbp-series-2)'},
    {label: 'Additional sources', value: 181, color: 'var(--dbp-series-3)'},
    {label: 'No answer', value: 16, color: 'var(--color-border-default)'}
  ]
};

// Analytics.dc.html Flow 2 "Case overview outcomes" (levels). pct is a ratio.
export const CASE_OUTCOME_LEVELS = [
  {boxes: [{label: 'Viewed cases only', description: 'First query, no further action', value: 950, pct: 0.93, tone: 'success'}]},
  {boxes: [{label: 'Narrowed, no summary', description: 'Asked again or filtered, never summarized', value: 0, pct: 0, tone: 'success'}]},
  {
    boxes: [
      {label: 'Summarized', description: 'Clicked Summarize at least once', value: 37, pct: 0.036, tone: 'success'},
      {label: 'Redirected to portal', description: 'A case link was offered', value: 32, pct: 0.031, tone: 'success'},
      {label: 'Summarized and redirected', description: 'Both, in any order', value: 3, pct: 0.003, tone: 'success'}
    ]
  }
];

// RecordDetail.dc.html R3 header card (header, chips, stats). The board shows the
// ID truncated; the copy value is the full ID known from the Records board.
export const RECORD_HEADER = {
  heading: 'vpn access issue',
  meta: 'onecx_user018@example.com · Dec 18, 2026, 6:40 AM – 6:41 AM',
  copyValue: '98354e68fbdd5750959ffda8beefdc1d',
  copyLabel: 'conversation sys_id',
  chips: [
    {tone: 'info', label: 'State: open'},
    {tone: 'neutral', label: 'Type: interactive'},
    {tone: 'neutral', label: 'Device: mobile web'},
    {tone: 'neutral', label: 'Topic: system'}
  ],
  stats: [
    {label: 'Messages', valueText: '17 (2 user)'},
    {label: 'Agent runs', value: 1, format: 'integer'},
    {label: 'Steps', value: 10, format: 'integer'},
    {label: 'Generations', value: 9, format: 'integer'},
    {label: 'Tool executions', valueText: '4 · 1 error', tone: 'warning'},
    {label: 'Duration', valueText: '1m 04s'}
  ]
};
