// Maps the Admin service result and the URL state to the admin-template `data`.
// Pure: no AIUX or lit imports, so node:test covers it.
import {ADMIN_ENTITIES, ENTITY_SCHEMA} from '../../data/admin-mock.js';
import {ALLOWED_FIELDS, ALLOWED_OPERATORS, PAGE_SIZE} from '../../data/admin-service.js';
import {decodeConditions} from '../../data/admin-query.js';

/**
 * The conditions the URL applies to the tab: the `query` parameter decoded
 * against that tab's allowlist. Anything else in the URL is dropped.
 * @param {{tab: string, query: string}} state
 * @returns {Array<{field: string, operator: string, value: string}>}
 */
export function appliedConditions(state) {
  const fields = ALLOWED_FIELDS[state?.tab];
  if (!fields) return [];
  return decodeConditions(state.query, fields, ALLOWED_OPERATORS);
}

function columnsFor(entity, messages) {
  const labels = messages.columns[entity];
  return ENTITY_SCHEMA[entity].columns.map((column) => {
    const built = {...column, label: labels[column.key] ?? column.key};
    if (column.type === 'badge') {
      built.badgeMap = {
        true: {tone: 'success', label: messages.yes},
        false: {tone: 'neutral', label: messages.no}
      };
    }
    return built;
  });
}

function filterFieldsFor(entity, messages) {
  const labels = messages.columns[entity];
  return ENTITY_SCHEMA[entity].filterFields.map((field) => ({
    key: field.key,
    label: labels[field.key] ?? field.key,
    type: field.type
  }));
}

function formFor(entity, messages) {
  const labels = messages.fields[entity];
  return {
    fields: ENTITY_SCHEMA[entity].form.map((field) => {
      const built = {name: field.name, label: labels[field.name] ?? field.name, type: field.type};
      if (field.required) built.required = true;
      if (field.span) built.span = field.span;
      if (field.options) {
        built.options = field.tiers
          ? field.options.map((value) => ({value, label: messages.boostOptions[value] ?? value}))
          : [...field.options];
      }
      return built;
    })
  };
}

// The row values the table, the delete confirmation and the editor read: the id,
// the columns, the mobile keys and the editor's form fields. Nothing else reaches the page.
function rowFor(row, keys) {
  const out = {id: row.id};
  for (const key of keys) out[key] = row[key] ?? null;
  return out;
}

/**
 * The text of a failed save, from the service's code. Unknown codes read as a
 * generic failure.
 * @param {ReturnType<typeof import('./messages.js').messages>} messages
 * @param {string} entity
 * @param {{code?: string, field?: string}} outcome
 * @returns {string}
 */
export function saveErrorMessage(messages, entity, outcome) {
  const tab = messages.tabs[entity];
  const fieldLabel = messages.fields[entity]?.[outcome?.field] ?? outcome?.field ?? '';
  switch (outcome?.code) {
    case 'required':
      return messages.saveError.required(fieldLabel);
    case 'duplicate':
      return messages.saveError.duplicate(fieldLabel);
    case 'invalid':
      return messages.saveError.invalid(fieldLabel);
    case 'notFound':
      return tab?.sentences.notFound ?? messages.saveError.generic;
    default:
      return tab?.sentences.saveFailed ?? messages.saveError.generic;
  }
}

/**
 * Builds the admin-template `data` for the URL state.
 *
 * `result` is the service result for the active tab, or null before the first
 * load (the table shows its loading state). `error` shows the table's error
 * state. Only the active tab carries rows and applied conditions; the other
 * tabs carry their labels and structure.
 *
 * @param {object|null} result
 * @param {{tab: string, query: string, page: number}} state
 * @param {ReturnType<typeof import('./messages.js').messages>} messages
 * @param {{error?: boolean, saveStatus?: object|null, toast?: object|null}} [status]
 */
export function toAdminData(result, state, messages, {error = false, saveStatus = null, toast = null} = {}) {
  const current = ADMIN_ENTITIES.includes(state?.tab) ? state.tab : ADMIN_ENTITIES[0];
  const applied = appliedConditions({tab: current, query: state?.query});
  // A result for another tab (a tab change that is still loading) never shows under this tab.
  const fresh = result && result.entity === current ? result : null;
  const tabs = ADMIN_ENTITIES.map((id) => {
    const meta = messages.tabs[id];
    const schema = ENTITY_SCHEMA[id];
    const base = {
      id,
      label: meta.label,
      icon: schema.icon,
      title: meta.title,
      description: meta.description,
      entity: meta.entity,
      labels: meta.labels,
      tableLabel: meta.tableLabel,
      nameKey: schema.nameKey,
      mobileKeys: [...schema.mobileKeys],
      columns: columnsFor(id, messages),
      filterFields: filterFieldsFor(id, messages),
      rows: [],
      applied: [],
      pagination: {page: 1, pageCount: 1, pageSize: PAGE_SIZE},
      emptyHeading: meta.emptyHeading,
      emptyBody: meta.emptyBody,
      state: 'loading'
    };
    if (id !== current) return base;
    if (error) return {...base, state: 'error', applied};
    if (!fresh) return {...base, applied};
    const keys = [
      ...schema.columns.map((column) => column.key),
      ...schema.mobileKeys,
      ...schema.form.map((field) => field.name)
    ];
    return {
      ...base,
      state: 'ready',
      rows: fresh.rows.map((row) => rowFor(row, keys)),
      applied,
      pagination: {
        page: fresh.pagination.page,
        pageCount: fresh.pagination.pageCount,
        pageSize: fresh.pagination.pageSize
      },
      emptyBody: applied.length ? meta.noMatchBody : meta.emptyBody
    };
  });

  const data = {
    header: {eyebrow: messages.header.eyebrow, title: messages.header.title, lead: messages.header.lead},
    tabs,
    defaultTab: current,
    forms: Object.fromEntries(ADMIN_ENTITIES.map((id) => [id, formFor(id, messages)])),
    toast: toast ?? null
  };
  if (saveStatus) data.editor = {saveStatus};
  return data;
}
