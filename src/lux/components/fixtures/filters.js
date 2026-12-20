// Board data for the filter organisms (Filters A, B, C, F, K; Records R2-R5; Overview R1).
// Copied from the board scripts, so stories and specs use the same values as the design.

export const STATE_OPTIONS = [
  {value: '', label: 'All states'},
  {value: 'open', label: 'Open'},
  {value: 'completed', label: 'Completed'},
  {value: 'faulted', label: 'Faulted'}
];

export const AGENT_OPTIONS = [
  {value: '', label: 'All agents'},
  {value: 'cx', label: 'MyNow Hub CX Agent'},
  {value: 'rr', label: 'Resolution Retriever'},
  {value: 'kf', label: 'Knowledge Finder'}
];

export const TIMEFRAME_OPTIONS = [
  {value: '', label: 'Any time'},
  {value: '7', label: 'Last 7 days'},
  {value: '14', label: 'Last 14 days'},
  {value: '28', label: 'Last 28 days'}
];

// Records R2: the draft-and-apply form fields.
export const RECORD_FIELDS = [
  {id: 'user', label: 'User', type: 'text', placeholder: 'Name or email'},
  {id: 'agent', label: 'Agent', type: 'select', options: AGENT_OPTIONS},
  {id: 'state', label: 'State', type: 'select', options: STATE_OPTIONS},
  {id: 'timeframe', label: 'Timeframe', type: 'select', options: TIMEFRAME_OPTIONS}
];

export const RECORD_APPLIED = {user: '', agent: 'cx', state: 'faulted', timeframe: ''};

export const RECORD_DRAFT = {user: 'lucas.s', agent: 'cx', state: 'open', timeframe: '14'};

export const LONG_FIELDS = [
  {
    id: 'user',
    label: 'Requester name or email address including department and region',
    type: 'text',
    placeholder: 'Search by requester name, email address or employee number'
  },
  {id: 'state', label: 'State of the conversation after the latest handoff', type: 'select', options: STATE_OPTIONS}
];

// Filters A: the global bar selects (Overview R1 uses the date range picker too).
export const BAR_SELECTS = [
  {id: 'agent', label: 'Agent', options: AGENT_OPTIONS, value: ''},
  {id: 'state', label: 'State', options: STATE_OPTIONS, value: 'open'}
];

export const LONG_SELECTS = [
  {
    id: 'agent',
    label: 'Agent handling the conversation after escalation',
    options: [{value: 'rr', label: 'Resolution Retriever (escalation review queue for billing and entitlements)'}],
    value: 'rr'
  }
];

// Filters C and Leaderboard R5: quick chips with counts.
export const QUICK_OPTIONS = [
  {value: 'all', label: 'All', count: 1240},
  {value: 'mine', label: 'Mine', count: 18},
  {value: 'handoff', label: 'Handoff', count: 23},
  {value: 'faulted', label: 'Faulted', count: 44}
];

export const QUICK_LONG_OPTIONS = [
  {value: 'a', label: 'Newly onboarded users unable to sign in to the support portal', count: 12345},
  {value: 'b', label: 'Escalated to a human agent', count: 3}
];

export const SOURCE_OPTIONS = [
  {value: 'now-learning', label: 'Now Learning', count: 2},
  {value: 'billing', label: 'Billing', count: 2},
  {value: 'marketing', label: 'Marketing', count: 1}
];

// Filters F: applied filter pills (locked ones show a lock and no remove button).
export const APPLIED = [
  {id: 'state', label: 'State: Faulted'},
  {id: 'agent', label: 'Agent: CX'},
  {id: 'timeframe', label: 'Last 14 days'}
];

export const APPLIED_LOCKED = [
  {id: 'tenant', label: 'Tenant: Dashboard boilerplate', locked: true},
  {id: 'state', label: 'State: Faulted'},
  {id: 'timeframe', label: 'Last 14 days'}
];

export const APPLIED_LONG = [
  {id: 'long', label: 'Requester: Newly onboarded user unable to log in to the support portal from a mobile browser'}
];

// Filters K: saved views.
export const VIEWS = [
  {id: 'all', name: 'All conversations', scope: 'Default'},
  {id: 'faulted', name: 'Faulted this week', scope: 'Mine'},
  {id: 'cx-open', name: 'CX agent · open', scope: 'Team'}
];

export const VIEWS_LONG = [
  {id: 'long', name: 'Faulted CX conversations raised by enterprise customers this quarter', scope: 'Shared with the support leadership team'}
];

// Condition builder (Filters E, Admin R4). Field keys are the page's allowlist; labels are display text.
export const CONDITION_FIELDS = [
  {key: 'title', label: 'Title', type: 'text'},
  {key: 'boost', label: 'Boost tier', type: 'number'},
  {key: 'active', label: 'Active', type: 'boolean'}
];

export const CONDITION_APPLIED = [
  {field: 'boost', operator: 'greater_than', value: '1'},
  {field: 'active', operator: 'equals', value: 'true'}
];

export const CONDITION_MOBILE_APPLIED = [
  ...CONDITION_APPLIED,
  {field: 'title', operator: 'starts_with', value: 'Escalated'}
];

export const CONDITION_LONG_FIELDS = [
  {key: 'requester', label: 'Requester name or email address including department and region', type: 'text'},
  {key: 'state', label: 'State of the conversation after the latest handoff', type: 'number'}
];

export const CONDITION_LONG_APPLIED = [
  {field: 'requester', operator: 'contains', value: 'Newly onboarded user unable to sign in to the support portal from a mobile browser'}
];

export const CONDITION_EDGE_APPLIED = [
  {field: 'boost', operator: 'equals', value: '0'},
  {field: 'boost', operator: 'less_than', value: '-1'},
  {field: 'boost', operator: 'equals', value: '1000000'},
  {field: 'boost', operator: 'greater_than', value: '0.5'}
];

// The first condition has no value, so the story shows its error at once.
export const CONDITION_ERROR_APPLIED = [
  {field: 'title', operator: 'contains', value: ''},
  {field: 'active', operator: 'equals', value: 'true'}
];

// Twelve conditions: the maximum, so Add filter is disabled.
export const CONDITION_MAX_APPLIED = Array.from({length: 12}, (_, i) =>
  i % 2 ? {field: 'title', operator: 'contains', value: `term ${i}`} : {field: 'boost', operator: 'greater_than', value: String(i)}
);

// Refine panel (Filters H, FiltersMobile 2). Checkbox and pills values are arrays; segmented holds one value.
export const REFINE_GROUPS = [
  {
    id: 'state',
    legend: 'State',
    type: 'pills',
    options: [
      {value: 'open', label: 'Open', count: 84},
      {value: 'completed', label: 'Completed', count: 1112},
      {value: 'faulted', label: 'Faulted', count: 44}
    ],
    value: ['open', 'faulted']
  },
  {
    id: 'timeframe',
    legend: 'Timeframe',
    type: 'segmented',
    options: [
      {value: '7', label: '7d'},
      {value: '14', label: '14d'},
      {value: '28', label: '28d'},
      {value: '90', label: '90d'}
    ],
    value: '14'
  },
  {
    id: 'agent',
    legend: 'Agent',
    type: 'checkbox',
    options: [
      {value: 'cx', label: 'MyNow Hub CX Agent', count: 702},
      {value: 'rr', label: 'Resolution Retriever', count: 496},
      {value: 'kf', label: 'Knowledge Finder', count: 61}
    ],
    value: ['cx']
  }
];

export const REFINE_LONG_GROUPS = [
  {
    id: 'segment',
    legend: 'Requester segment and region for escalated conversations after handoff',
    type: 'checkbox',
    options: [
      {value: 'a', label: 'Newly onboarded users unable to sign in to the support portal', count: 12345},
      {value: 'b', label: 'Escalated to a human agent', count: 3}
    ],
    value: ['a']
  },
  {
    id: 'timeframe',
    legend: 'Timeframe for the report',
    type: 'segmented',
    options: [
      {value: '7', label: 'Last 7 days'},
      {value: '14', label: 'Last 14 days'}
    ],
    value: '7'
  }
];

export const REFINE_EDGE_GROUPS = [
  {
    id: 'state',
    legend: 'State',
    type: 'pills',
    options: [
      {value: 'zero', label: 'Zero', count: 0},
      {value: 'large', label: 'Large', count: 1000000}
    ],
    value: []
  },
  {
    id: 'agent',
    legend: 'Agent',
    type: 'checkbox',
    options: [{value: 'none', label: 'No matches', count: 0}],
    value: []
  }
];

export const REFINE_EMPTY_GROUPS = [{id: 'state', legend: 'State', type: 'pills', options: [], value: []}];
