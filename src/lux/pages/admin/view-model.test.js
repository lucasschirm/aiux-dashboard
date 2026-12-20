import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {appliedConditions, saveErrorMessage, toAdminData} from './view-model.js';
import {encodeConditions} from '../../data/admin-query.js';

// Stand-in messages: the view model only reads these keys, and each function
// returns a recognisable string.
const messages = {
  header: {eyebrow: 'Admin', title: 'Administration', lead: 'Lead'},
  tabs: {
    widgets: {label: 'Widgets', title: 'Manage widgets', description: 'D', entity: 'widget', tableLabel: 'Widget records', emptyHeading: 'No widgets', emptyBody: 'Add one.', noMatchBody: 'No widget matches.', sentences: {saved: 'Saved widget.', deleted: 'Deleted the widget.', deleteFailed: 'The widget could not be deleted.', notFound: 'This widget no longer exists.', saveFailed: 'The widget was not saved.'}, labels: {new: 'New widget', edit: 'Edit widget', save: 'Save widget', deleteHeading: 'Delete this widget?'}},
    taxonomy: {label: 'Taxonomy', title: 'Manage intent taxonomy', description: 'D', entity: 'taxonomy entry', tableLabel: 'Taxonomy records', emptyHeading: 'No taxonomy entries', emptyBody: 'Add an intent.', noMatchBody: 'No intent matches.', sentences: {saved: 'Saved taxonomy entry.', deleted: 'Deleted the taxonomy entry.', deleteFailed: 'The taxonomy entry could not be deleted.', notFound: 'This taxonomy entry no longer exists.', saveFailed: 'The taxonomy entry was not saved.'}, labels: {new: 'New taxonomy entry', edit: 'Edit taxonomy entry', save: 'Save taxonomy entry', deleteHeading: 'Delete this taxonomy entry?'}},
    config: {label: 'Config', title: 'Manage scoring rules', description: 'D', entity: 'config rule', tableLabel: 'Config records', emptyHeading: 'No rules', emptyBody: 'None.', noMatchBody: 'No rule matches.', sentences: {saved: 'Saved config rule.', deleted: 'Deleted the config rule.', deleteFailed: 'The config rule could not be deleted.', notFound: 'This config rule no longer exists.', saveFailed: 'The config rule was not saved.'}, labels: {new: 'New config rule', edit: 'Edit config rule', save: 'Save config rule', deleteHeading: 'Delete this config rule?'}},
    exposures: {label: 'Exposures', title: 'Manage exposures', description: 'D', entity: 'exposure', tableLabel: 'Exposure records', emptyHeading: 'No exposures', emptyBody: 'None yet.', noMatchBody: 'No exposure matches.', sentences: {saved: 'Saved exposure.', deleted: 'Deleted the exposure.', deleteFailed: 'The exposure could not be deleted.', notFound: 'This exposure no longer exists.', saveFailed: 'The exposure was not saved.'}, labels: {new: 'New exposure', edit: 'Edit exposure', save: 'Save exposure', deleteHeading: 'Delete this exposure?'}}
  },
  columns: {
    widgets: {name: 'Name', key: 'Widget key', type: 'Type', contentType: 'Content type', source: 'Source system', boost: 'Boost tier', active: 'Active'},
    taxonomy: {name: 'Intent', tid: 'Taxonomy ID', jtbd: 'JTBD tag', cat: 'Intent category', sub: 'Intent sub-category'},
    config: {name: 'Rule key', value: 'Value', type: 'Type', desc: 'Description'},
    exposures: {name: 'Name', widget: 'Widget', task: 'Task ID', count: 'Exposure count', seen: 'Last exposed', eng: 'Last engaged'}
  },
  fields: {
    widgets: {key: 'Widget key', name: 'Title', description: 'Short description', type: 'Type', contentType: 'Content type', source: 'Source system', boost: 'Boost tier', active: 'Active'},
    taxonomy: {name: 'Intent', tid: 'Taxonomy ID', jtbd: 'JTBD tag', cat: 'Intent category', sub: 'Intent sub-category'},
    config: {name: 'Rule key', value: 'Value', type: 'Type', desc: 'Description'},
    exposures: {name: 'Name', widget: 'Widget', task: 'Task ID', count: 'Exposure count'}
  },
  boostOptions: {'': 'No strategic boost', 1: 'Tier 1', 2: 'Tier 2', 3: 'Tier 3'},
  yes: 'Yes',
  no: 'No',
  saveError: {
    required: (f) => `${f} is required`,
    duplicate: (f) => `${f} must be unique`,
    invalid: (f) => `${f} must be a number`,
    generic: 'The record was not saved.'
  }
};

const WIDGET_ROW = {
  id: 'learning_credits', key: 'learning_credits', name: 'Learning credits', type: 'action', contentType: 'learning',
  source: 'Now Learning', boost: 2, active: false, description: 'not shown', intents: ['x']
};

const result = (overrides = {}) => ({
  entity: 'widgets',
  rows: [WIDGET_ROW],
  columns: [],
  pagination: {page: 1, pageCount: 2, pageSize: 25, total: 40},
  ...overrides
});

const state = (overrides = {}) => ({tab: 'widgets', query: '', page: 1, ...overrides});

describe('a result from another tab', () => {
  it('leaves the active tab loading and shows the other tab only under its own tab', () => {
    const configResult = {entity: 'config', rows: [{id: 'weight.importance', name: 'weight.importance', value: '5', type: 'number', desc: 'x'}], pagination: {page: 1, pageCount: 2, pageSize: 25, total: 40}};
    const data = toAdminData(configResult, state({tab: 'widgets'}), messages);
    assert.equal(data.tabs[0].state, 'loading');
    assert.deepEqual(data.tabs[0].rows, []);
    assert.equal(data.tabs[2].rows.length, 0);
    const shown = toAdminData(configResult, state({tab: 'config'}), messages);
    assert.equal(shown.tabs[2].state, 'ready');
    assert.equal(shown.tabs[2].rows[0].name, 'weight.importance');
  });
});

describe('appliedConditions', () => {
  it('decodes the query against the tab allowlist and drops anything else', () => {
    const query = `active:equals:true;evil:drop:x;${encodeURIComponent('source')}:contains:Learn`;
    assert.deepEqual(appliedConditions({tab: 'widgets', query}), [
      {field: 'active', operator: 'equals', value: 'true'},
      {field: 'source', operator: 'contains', value: 'Learn'}
    ]);
  });

  it('gives no conditions for an unknown tab', () => {
    assert.deepEqual(appliedConditions({tab: 'nope', query: 'name:contains:x'}), []);
  });

  it('keeps a field that another tab allows only for that tab', () => {
    const query = encodeConditions([{field: 'boost', operator: 'equals', value: '2'}]);
    assert.deepEqual(appliedConditions({tab: 'taxonomy', query}), []);
    assert.equal(appliedConditions({tab: 'widgets', query}).length, 1);
  });
});

describe('toAdminData', () => {
  it('has the template shape: header, tabs, defaultTab and forms', () => {
    const data = toAdminData(result(), state(), messages);
    assert.deepEqual(Object.keys(data), ['header', 'tabs', 'defaultTab', 'forms', 'toast']);
    assert.deepEqual(data.header, {eyebrow: 'Admin', title: 'Administration', lead: 'Lead'});
    assert.deepEqual(data.tabs.map((tab) => tab.id), ['widgets', 'taxonomy', 'config', 'exposures']);
    assert.equal(data.defaultTab, 'widgets');
    assert.deepEqual(Object.keys(data.forms), ['widgets', 'taxonomy', 'config', 'exposures']);
    assert.equal(data.toast, null);
    assert.equal('editor' in data, false);
  });

  it('maps the active tab rows, pagination and columns from the result', () => {
    const data = toAdminData(result(), state(), messages);
    const active = data.tabs[0];
    assert.equal(active.state, 'ready');
    assert.deepEqual(active.pagination, {page: 1, pageCount: 2, pageSize: 25});
    assert.equal(active.nameKey, 'name');
    assert.equal(active.columns[0].label, 'Name');
    assert.equal(active.columns[0].rowHeader, true);
    assert.equal(active.emptyBody, 'Add one.');
  });

  it('keeps only the id, the columns, the mobile keys and the editor fields of each row', () => {
    const [row] = toAdminData(result(), state(), messages).tabs[0].rows;
    assert.deepEqual(Object.keys(row).sort(), ['active', 'boost', 'contentType', 'description', 'id', 'key', 'name', 'source', 'type']);
    assert.equal(row.active, false);
    assert.equal(row.intents, undefined);
  });

  it('uses the page clamped by the service, not the requested page', () => {
    const data = toAdminData(result({pagination: {page: 2, pageCount: 2, pageSize: 25, total: 30}}), state({page: 9}), messages);
    assert.equal(data.tabs[0].pagination.page, 2);
  });

  it('gives the template a loading table before the first result, and an error table on a failed load', () => {
    assert.equal(toAdminData(null, state(), messages).tabs[0].state, 'loading');
    const failed = toAdminData(null, state(), messages, {error: true});
    assert.equal(failed.tabs[0].state, 'error');
    assert.deepEqual(failed.tabs[0].rows, []);
  });

  it('shows the no-match text when conditions are applied, and the empty text when none are', () => {
    const query = encodeConditions([{field: 'source', operator: 'contains', value: 'zzz'}]);
    const filtered = toAdminData(result({rows: []}), state({query}), messages);
    assert.equal(filtered.tabs[0].emptyBody, 'No widget matches.');
    assert.equal(filtered.tabs[0].applied.length, 1);
    const plain = toAdminData(result({rows: []}), state(), messages);
    assert.equal(plain.tabs[0].emptyBody, 'Add one.');
  });

  it('gives the other tabs their labels and structure with no rows', () => {
    const data = toAdminData(result(), state(), messages);
    for (const tab of data.tabs.slice(1)) {
      assert.deepEqual(tab.rows, []);
      assert.ok(tab.columns.length > 0);
      assert.equal(tab.label.length > 0, true);
    }
  });

  it('follows the tab in the URL: defaultTab and the active rows move with it', () => {
    const data = toAdminData(result({entity: 'taxonomy', rows: []}), state({tab: 'taxonomy'}), messages);
    assert.equal(data.defaultTab, 'taxonomy');
    assert.equal(data.tabs[1].state, 'ready');
    assert.equal(data.tabs[0].state, 'loading');
  });

  it('falls back to the first tab for an unknown tab', () => {
    const data = toAdminData(null, state({tab: 'nope'}), messages);
    assert.equal(data.defaultTab, 'widgets');
  });

  it('maps the boost tiers to their labels and the badge to yes and no', () => {
    const data = toAdminData(null, state(), messages);
    const boost = data.forms.widgets.fields.find((field) => field.name === 'boost');
    assert.deepEqual(boost.options[0], {value: '', label: 'No strategic boost'});
    assert.deepEqual(boost.options.map((option) => option.label), ['No strategic boost', 'Tier 1', 'Tier 2', 'Tier 3']);
    const active = data.tabs[0].columns.find((column) => column.key === 'active');
    assert.equal(active.badgeMap.true.label, 'Yes');
    assert.equal(active.badgeMap.false.label, 'No');
  });

  it('marks the required editor fields and leaves the others without the flag', () => {
    const fields = toAdminData(null, state(), messages).forms.taxonomy.fields;
    assert.equal(fields.find((field) => field.name === 'tid').required, true);
    assert.equal(fields.find((field) => field.name === 'cat').required, undefined);
  });

  it('passes the tab labels from the messages, so the template builds no entity sentence', () => {
    const data = toAdminData(result(), state(), messages);
    assert.deepEqual(data.tabs[0].labels, {new: 'New widget', edit: 'Edit widget', save: 'Save widget', deleteHeading: 'Delete this widget?'});
  });

  it('passes the save status and the toast through', () => {
    const saveStatus = {state: 'error', saveId: 'abc', message: 'A widget with this Widget key already exists.'};
    const toast = {tone: 'success', message: 'Saved widget.'};
    const data = toAdminData(null, state(), messages, {saveStatus, toast});
    assert.deepEqual(data.editor, {saveStatus});
    assert.deepEqual(data.toast, toast);
  });
});

describe('saveErrorMessage', () => {
  it('maps each service code to its message, naming the field or the entity where the sentence needs it', () => {
    assert.equal(saveErrorMessage(messages, 'taxonomy', {code: 'required', field: 'tid'}), 'Taxonomy ID is required');
    assert.equal(
      saveErrorMessage(messages, 'taxonomy', {code: 'duplicate', field: 'name'}),
      'Intent must be unique'
    );
    assert.equal(saveErrorMessage(messages, 'widgets', {code: 'notFound', field: 'key'}), 'This widget no longer exists.');
    assert.equal(saveErrorMessage(messages, 'exposures', {code: 'failed'}), 'The exposure was not saved.');
  });

  it('reads an unknown or missing code as a generic failure', () => {
    assert.equal(saveErrorMessage(messages, 'config', {code: 'weird'}), 'The config rule was not saved.');
    assert.equal(saveErrorMessage(messages, 'config', undefined), 'The config rule was not saved.');
    assert.equal(saveErrorMessage(messages, 'nope', {code: 'failed'}), 'The record was not saved.');
  });
});
