// Editor and detail-panel data copied from the design boards (English, as the boards show it).
// Stories import these; the build excludes fixtures/ (aiux.json, .nowpackignore).
// Numbers are raw values (ratios are 0 to 1); the components format them.

// Admin.dc.html TAX: JTBD -> intent category -> intent sub-category.
export const TAX = {
  learn: {Training: ['Course progress', 'Credits'], Certification: ['Exam booking']},
  support: {Cases: ['Case status'], Access: ['Network']}
};

// Admin.dc.html R5 "Intent targeting" cascade levels.
export const INTENT_LEVELS = [
  {name: 'jtbd', label: 'JTBD', placeholder: 'No intent targeting'},
  {name: 'category', label: 'Intent category', placeholder: 'Any category'},
  {name: 'subcategory', label: 'Intent sub-category', placeholder: 'Any sub-category'}
];

// Admin.dc.html TAX intents, offered as suggestions by the intents tag input.
export const INTENT_SUGGESTIONS = ['resume_course', 'credits_expiry', 'case_update', 'vpn_access', 'upgrade_plan'];

// Admin.dc.html R5 widget edit form, in board order. `span: 2` rows take the full width.
export const WIDGET_FIELDS = [
  {name: 'key', label: 'Widget key', type: 'text', required: true},
  {name: 'name', label: 'Title', type: 'text', required: true},
  {name: 'description', label: 'Short description', type: 'textarea', required: true, span: 2},
  {name: 'type', label: 'Type', type: 'select', required: true, options: ['action', 'awareness']},
  {
    name: 'contentType',
    label: 'Content type',
    type: 'select',
    required: true,
    options: ['learning', 'case', 'incident', 'billing', 'campaign'],
    hint: 'How per-user content is fetched for importance and time sensitivity.'
  },
  {name: 'source', label: 'Source system', type: 'text'},
  {name: 'boost', label: 'Boost tier', type: 'select', options: ['No strategic boost', 'Tier 2', 'Tier 1', 'Tier 3']},
  {
    name: 'intentPath',
    label: 'Intent',
    type: 'cascade',
    group: 'Intent targeting',
    levels: INTENT_LEVELS,
    tree: TAX,
    hint: 'Each level is disabled until its parent is chosen; changing a parent clears its children.'
  },
  {
    name: 'intents',
    label: 'Intents',
    type: 'tags',
    group: 'Intent targeting',
    suggestions: INTENT_SUGGESTIONS,
    placeholder: 'Search intents…'
  },
  {
    name: 'eligibility',
    label: 'Eligibility',
    type: 'code',
    span: 2,
    hint: '"all" or a JSON array of user sys_ids.'
  },
  {name: 'active', label: 'Active', type: 'toggle', span: 2, hint: 'Inactive widgets are not shown to users.'}
];

// Admin.dc.html R5 "Learning credits about to expire" as the edit drawer shows it.
export const WIDGET_VALUES = {
  key: 'learning_credits',
  name: 'Learning credits about to expire',
  description: 'Shows learners the credits that expire in the next 90 days.',
  type: 'action',
  contentType: 'learning',
  source: 'Now Learning',
  boost: 'Tier 2',
  intentPath: ['learn', 'Training', ''],
  intents: ['resume_course', 'credits_expiry'],
  eligibility: 'all',
  active: true
};

// Leaderboard.dc.html R6 widget detail, row "Learning credits about to expire".
// Lifecycle counts are raw; the funnel formats them. Rank bins are shares of impressions.
export const WIDGET_DETAIL = {
  name: 'Learning credits about to expire',
  key: 'learning_credits',
  type: 'Action',
  source: 'Now Learning',
  boostTier: '2',
  health: {tone: 'success', label: 'Healthy'},
  active: true,
  suggestion: {tone: 'success', text: 'Keep as is; consider a higher boost tier.'},
  lifecycle: [
    {label: 'Received', value: 6420},
    {label: 'Shown', value: 5890},
    {label: 'Engaged', value: 1838},
    {label: 'Completed', value: 1104},
    {label: 'Dismissed', value: 183}
  ],
  rankAvgText: '1.8',
  rankBins: [
    {label: '1', value: 0.38},
    {label: '2', value: 0.24},
    {label: '3', value: 0.14},
    {label: '4', value: 0.09},
    {label: '5', value: 0.06},
    {label: '6', value: 0.04},
    {label: '7', value: 0.03},
    {label: '8', value: 0.02},
    {label: '9+', value: 0}
  ],
  engagement: [
    {label: 'CTA link', value: 0.46},
    {label: 'CTA button', value: 0.28},
    {label: 'Assistant handoff', value: 0.12},
    {label: 'Tag link', value: 0.06},
    {label: 'Dismiss', value: 0.08}
  ],
  editHref: 'admin'
};

// Leaderboard.dc.html row "Renew subscription": signals arrive but the widget never shows,
// so engagement, dismissal and rank are null. Rank and engagement render as an em dash or an empty state.
export const WIDGET_NEVER_SHOWN = {
  name: 'Renew subscription',
  key: 'renew_sub',
  type: 'Action',
  source: 'Billing',
  boostTier: '2',
  health: {tone: 'neutral', label: 'Never shown'},
  active: true,
  suggestion: {tone: 'info', text: 'Signals arrive but the card never ranks high enough to show. Review the boost tier.'},
  lifecycle: [
    {label: 'Received', value: 1120},
    {label: 'Shown', value: 0},
    {label: 'Completed', value: 0}
  ],
  rankAvgText: '—',
  rankBins: [],
  engagement: [],
  editHref: 'admin'
};
