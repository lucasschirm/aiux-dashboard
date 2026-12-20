// Admin.dc.html board data in the admin-template `data` shape (English, as the board shows it).
// Stories import these; the build excludes fixtures/ (aiux.json, .nowpackignore).
// The host returns rows after the field filters apply, so the rows here already match `applied`.
import {WIDGET_FIELDS} from './editors.js';

const ACTIVE_BADGES = {true: {tone: 'success', label: 'Yes'}, false: {tone: 'neutral', label: 'No'}};

const WIDGET_COLUMNS = [
  {key: 'name', label: 'Name', type: 'text', sortable: true, truncate: 260, rowHeader: true},
  {key: 'key', label: 'Widget key', type: 'mono', sortable: true},
  {key: 'type', label: 'Type', type: 'text', sortable: true},
  {key: 'contentType', label: 'Content type', type: 'text', sortable: true},
  {key: 'source', label: 'Source system', type: 'text', sortable: true, truncate: 200},
  {key: 'boost', label: 'Boost tier', type: 'number', format: 'integer', sortable: true, align: 'end'},
  {key: 'active', label: 'Active', type: 'badge', sortable: true, badgeMap: ACTIVE_BADGES}
];

const WIDGET_ROWS = [
  {
    id: 'learning_credits', name: 'Learning credits about to expire', key: 'learning_credits', type: 'action', contentType: 'learning',
    source: 'Now Learning', boost: 2, active: true, description: 'Shows learners the credits that expire in the next 90 days.',
    intents: ['resume_course', 'credits_expiry'], eligibility: 'all',
    intentPath: ['learn', 'Training', 'Course progress']
  },
  {
    id: 'resume_learning', name: 'Resume learning', key: 'resume_learning', type: 'action', contentType: 'learning',
    source: 'Now Learning', boost: 1, active: true, description: 'Brings learners back to the course they paused.',
    intents: ['resume_course'], eligibility: 'all'
  }
];

const WIDGET_FILTER_FIELDS = [
  {key: 'name', label: 'Name', type: 'text'},
  {key: 'key', label: 'Widget key', type: 'text'},
  {key: 'type', label: 'Type', type: 'text'},
  {key: 'contentType', label: 'Content type', type: 'text'},
  {key: 'source', label: 'Source system', type: 'text'},
  {key: 'boost', label: 'Boost tier', type: 'number'},
  {key: 'active', label: 'Active', type: 'boolean'}
];

const TAXONOMY_COLUMNS = [
  {key: 'name', label: 'Intent', type: 'text', sortable: true, rowHeader: true},
  {key: 'tid', label: 'Taxonomy ID', type: 'mono', sortable: true},
  {key: 'jtbd', label: 'JTBD tag', type: 'text', sortable: true},
  {key: 'cat', label: 'Intent category', type: 'text', sortable: true},
  {key: 'sub', label: 'Intent sub-category', type: 'text', sortable: true}
];

const TAXONOMY_ROWS = [
  {id: 'resume_course', name: 'resume_course', tid: 'TX-0001', jtbd: 'Learn and certify', cat: 'Training', sub: 'Course progress'},
  {id: 'credits_expiry', name: 'credits_expiry', tid: 'TX-0002', jtbd: 'Learn and certify', cat: 'Training', sub: 'Credits'},
  {id: 'case_update', name: 'case_update', tid: 'TX-0101', jtbd: 'Get support', cat: 'Cases', sub: 'Case status'},
  {id: 'vpn_access', name: 'vpn_access', tid: 'TX-0140', jtbd: 'Get support', cat: 'Access', sub: 'Network'},
  {id: 'upgrade_plan', name: 'upgrade_plan', tid: 'TX-0201', jtbd: 'Manage instance', cat: 'Upgrades', sub: 'Planning'}
];

const CONFIG_COLUMNS = [
  {key: 'name', label: 'Rule key', type: 'text', sortable: true, rowHeader: true},
  {key: 'value', label: 'Value', type: 'mono', sortable: true},
  {key: 'type', label: 'Type', type: 'text', sortable: true},
  {key: 'desc', label: 'Description', type: 'text', truncate: 360}
];

const CONFIG_ROWS = [
  {id: 'weight.importance', name: 'weight.importance', value: '5', type: 'number', desc: 'Weight applied to importance'},
  {id: 'weight.intent', name: 'weight.intent', value: '2', type: 'number', desc: 'Weight applied to the intent sub-score'},
  {id: 'weight.timeSensitivity', name: 'weight.timeSensitivity', value: '3', type: 'number', desc: 'Weight applied to time sensitivity'},
  {id: 'fatigue.tiers', name: 'fatigue.tiers', value: '[{"min":3,"max":4,"penalty":5}, …]', type: 'json', desc: 'Penalty per exposure tier'},
  {id: 'insights.traces.enabled', name: 'insights.traces.enabled', value: 'true', type: 'boolean', desc: 'Show the Records page (rollout flag)'}
];

const EXPOSURE_COLUMNS = [
  {key: 'name', label: 'Name', type: 'text', sortable: true, truncate: 260, rowHeader: true},
  {key: 'widget', label: 'Widget', type: 'text', sortable: true, truncate: 260},
  {key: 'task', label: 'Task ID', type: 'mono', sortable: true},
  {key: 'count', label: 'Exposure count', type: 'number', format: 'integer', sortable: true, align: 'end'},
  {key: 'seen', label: 'Last exposed', type: 'text', sortable: true},
  {key: 'eng', label: 'Last engaged', type: 'text', sortable: true}
];

const EXPOSURE_ROWS = [
  {id: 'e1', name: 'OneCX User018 — Learning credits', widget: 'Learning credits about to expire', task: 'LCA0362188', count: 3, seen: 'Dec 18, 6:40 AM', eng: '—'},
  {id: 'e2', name: 'OneCX User001 — Case awaiting', widget: 'Case awaiting your info', task: 'CS9775757', count: 1, seen: 'Dec 17, 2:36 PM', eng: 'Dec 17, 2:37 PM'},
  {id: 'e3', name: 'OneCX User014 — Upgrade', widget: 'Upgrade available', task: '—', count: 7, seen: 'Dec 14, 5:37 PM', eng: '—'},
  {id: 'e4', name: 'OneCX User003 — Billing', widget: 'Billing overdue', task: 'INV-20931', count: 5, seen: 'Dec 15, 7:26 AM', eng: '—'}
];

// The widget editor uses the board's field set (editors.js WIDGET_FIELDS: intent cascade, intent tags,
// eligibility code). Boost options carry the board's tier labels; row values are the tier numbers.
const BOOST_OPTIONS = [
  {value: '', label: 'No strategic boost'},
  {value: '2', label: 'Tier 2'},
  {value: '1', label: 'Tier 1'},
  {value: '3', label: 'Tier 3'}
];

// Rows use `contentType`; the editor field is named `ct` in editors.js, so it is renamed here.
const WIDGET_FORM = {
  fields: WIDGET_FIELDS.map((field) => {
    if (field.name === 'boost') return {...field, options: BOOST_OPTIONS};
    if (field.name === 'ct') return {...field, name: 'contentType'};
    return field;
  })
};

const TAXONOMY_FORM = {
  fields: [
    {name: 'name', label: 'Intent', type: 'text', required: true},
    {name: 'tid', label: 'Taxonomy ID', type: 'text', required: true},
    {name: 'jtbd', label: 'JTBD tag', type: 'select', required: true, options: ['Learn and certify', 'Get support', 'Manage instance']},
    {name: 'cat', label: 'Intent category', type: 'text'},
    {name: 'sub', label: 'Intent sub-category', type: 'text'}
  ]
};

const CONFIG_FORM = {
  fields: [
    {name: 'name', label: 'Rule key', type: 'text', required: true},
    {name: 'value', label: 'Value', type: 'text', required: true},
    {name: 'type', label: 'Type', type: 'select', required: true, options: ['number', 'json', 'boolean']},
    {name: 'desc', label: 'Description', type: 'textarea', span: 2}
  ]
};

const EXPOSURE_FORM = {
  fields: [
    {name: 'name', label: 'Name', type: 'text', required: true},
    {name: 'widget', label: 'Widget', type: 'text'},
    {name: 'task', label: 'Task ID', type: 'text'},
    {name: 'count', label: 'Exposure count', type: 'text'}
  ]
};

const TABS = [
  {
    id: 'widgets', label: 'Widgets', icon: 'ai-sparkle', title: 'Manage widgets',
    description: 'Configure card templates, intent targeting, eligibility and strategic boosts.',
    entity: 'widget', labels: {new: 'New widget', edit: 'Edit widget', save: 'Save widget', deleteHeading: 'Delete this widget?'}, tableLabel: 'Widget records', nameKey: 'name', mobileKeys: ['key', 'type'],
    columns: WIDGET_COLUMNS, rows: WIDGET_ROWS, filterFields: WIDGET_FILTER_FIELDS,
    applied: [
      {field: 'active', operator: 'equals', value: 'true'},
      {field: 'source', operator: 'contains', value: 'Learn'}
    ],
    pagination: {page: 1, pageCount: 1, pageSize: 25}, emptyHeading: 'No widgets', emptyBody: 'No widget matches the filters.'
  },
  {
    id: 'taxonomy', label: 'Taxonomy', icon: 'tree-flow', title: 'Manage intent taxonomy',
    description: 'Maintain the JTBD, category, sub-category and intent hierarchy used for matching.',
    entity: 'taxonomy entry', labels: {new: 'New taxonomy entry', edit: 'Edit taxonomy entry', save: 'Save taxonomy entry', deleteHeading: 'Delete this taxonomy entry?'}, tableLabel: 'Taxonomy records', nameKey: 'name', mobileKeys: ['tid', 'jtbd'],
    columns: TAXONOMY_COLUMNS, rows: TAXONOMY_ROWS, filterFields: TAXONOMY_COLUMNS.map(({key, label}) => ({key, label, type: 'text'})),
    applied: [], pagination: {page: 1, pageCount: 1, pageSize: 25}, emptyHeading: 'No taxonomy entries', emptyBody: 'Add an intent to start matching.'
  },
  {
    id: 'config', label: 'Config', icon: 'sliders', title: 'Manage scoring rules',
    description: 'Review and tune the configuration that controls ranking weights and penalties.',
    entity: 'config rule', labels: {new: 'New config rule', edit: 'Edit config rule', save: 'Save config rule', deleteHeading: 'Delete this config rule?'}, tableLabel: 'Config records', nameKey: 'name', mobileKeys: ['value', 'type'],
    columns: CONFIG_COLUMNS, rows: CONFIG_ROWS, filterFields: CONFIG_COLUMNS.map(({key, label}) => ({key, label, type: 'text'})),
    applied: [], pagination: {page: 1, pageCount: 1, pageSize: 25}, emptyHeading: 'No rules', emptyBody: 'No scoring rule is configured.'
  },
  {
    id: 'exposures', label: 'Exposures', icon: 'chart-speedometer', title: 'Manage exposures',
    description: 'Inspect per-user exposure counters and the latest engagement timestamps.',
    entity: 'exposure', labels: {new: 'New exposure', edit: 'Edit exposure', save: 'Save exposure', deleteHeading: 'Delete this exposure?'}, tableLabel: 'Exposure records', nameKey: 'name', mobileKeys: ['widget', 'seen'],
    columns: EXPOSURE_COLUMNS, rows: EXPOSURE_ROWS, filterFields: EXPOSURE_COLUMNS.map(({key, label}) => ({key, label, type: 'text'})),
    applied: [], pagination: {page: 1, pageCount: 1, pageSize: 25}, emptyHeading: 'No exposures', emptyBody: 'No user has been exposed to a widget yet.'
  }
];

export const ADMIN_BASE = {
  header: {eyebrow: 'Admin', title: 'Administration', lead: 'Manage card configuration and taxonomy, review exposures and tune scoring rules.'},
  defaultTab: 'widgets',
  tabs: TABS,
  forms: {widgets: WIDGET_FORM, taxonomy: TAXONOMY_FORM, config: CONFIG_FORM, exposures: EXPOSURE_FORM},
  toast: null
};

// Replaces fields of one tab (by id) in a data object.
function patchTab(data, id, patch) {
  return {...data, tabs: data.tabs.map((tab) => (tab.id === id ? {...tab, ...patch} : tab))};
}

export const ADMIN_DATA = ADMIN_BASE;

export const ADMIN_LOADING = patchTab(ADMIN_BASE, 'widgets', {state: 'loading', rows: []});

export const ADMIN_EMPTY = patchTab(ADMIN_BASE, 'widgets', {rows: [], applied: []});

export const ADMIN_ERROR = patchTab(ADMIN_BASE, 'widgets', {state: 'error', rows: []});

export const ADMIN_LONG_TEXT = patchTab(ADMIN_BASE, 'widgets', {
  description: 'Configure card templates, intent targeting, eligibility, strategic boosts and the audience rules that decide which users see each widget across every region and language.',
  rows: WIDGET_ROWS.map((row) => ({
    ...row,
    name: 'Learning credits about to expire for every enrolled learner in the Knowledge 26 programme across all regions and languages',
    source: 'Now Learning and Customer Service Learning Hub international partner integration',
    description: 'Shows learners the credits that expire in the next 90 days, with a link to the renewal path for each region and the reminder schedule that applies to them.'
  }))
});

export const ADMIN_EDITOR_OPEN = {...ADMIN_BASE, initialEditor: {mode: 'edit', id: 'learning_credits'}};

export const ADMIN_DELETE_CONFIRM = {...ADMIN_BASE, initialDelete: {id: 'resume_learning'}};

export const ADMIN_FILTER_ERRORS = patchTab(ADMIN_BASE, 'widgets', {
  applied: [
    {field: 'active', operator: 'equals', value: 'true'},
    {field: 'source', operator: 'contains', value: ''}
  ]
});

export const ADMIN_TAXONOMY = {...ADMIN_BASE, defaultTab: 'taxonomy'};
