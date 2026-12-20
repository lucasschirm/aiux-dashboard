// Mock service for the Admin page. Every call is async and awaits mockLatency()
// once, so a real backend can replace it without touching the page. Records
// live in memory; saves and deletes change them until resetMockStore().
import {mockLatency} from './mock/latency.js';
import {registerStore} from './mock/store.js';
import {paginate} from './query.js';
import {ADMIN_ENTITIES, ENTITY_SCHEMA, seedRows} from './admin-mock.js';

export const PAGE_SIZE = 25;

/** Operators a condition may use; the condition builder offers these for its field types. */
export const ALLOWED_OPERATORS = Object.freeze([
  'contains',
  'equals',
  'starts_with',
  'is_empty',
  'is_not_empty',
  'greater_than',
  'less_than'
]);

/** Filter fields per entity: the only fields a `query` condition may name. */
export const ALLOWED_FIELDS = Object.freeze(
  Object.fromEntries(
    ADMIN_ENTITIES.map((entity) => [entity, Object.freeze(ENTITY_SCHEMA[entity].filterFields.map((field) => field.key))])
  )
);

let store = new Map();

function resetStore() {
  store = new Map(ADMIN_ENTITIES.map((entity) => [entity, seedRows(entity)]));
}
resetStore();
registerStore(resetStore);

function schemaOf(entity) {
  const schema = ENTITY_SCHEMA[entity];
  if (!schema) throw new Error(`unknown admin entity: ${entity}`);
  return schema;
}

function rowsOf(entity) {
  schemaOf(entity);
  return store.get(entity);
}

const isBlank = (value) => value === null || value === undefined || String(value).trim() === '';

function isEmptyCell(cell) {
  return isBlank(cell);
}

// One condition against one row. Text compares case-insensitively; a number
// field compares numerically (a value that is not a number matches nothing);
// a boolean field compares its 'true' / 'false' text.
function matches(row, {field, operator, value}, type) {
  const cell = row[field];
  if (operator === 'is_empty') return isEmptyCell(cell);
  if (operator === 'is_not_empty') return !isEmptyCell(cell);
  if (type === 'number') {
    if (isEmptyCell(cell)) return false;
    const left = Number(cell);
    const right = Number(value);
    if (!Number.isFinite(left) || !Number.isFinite(right)) return false;
    if (operator === 'equals') return left === right;
    if (operator === 'greater_than') return left > right;
    if (operator === 'less_than') return left < right;
    return false;
  }
  if (type === 'boolean') {
    return operator === 'equals' && String(cell) === value.trim().toLowerCase();
  }
  const text = String(cell ?? '').toLowerCase();
  const needle = value.trim().toLowerCase();
  if (operator === 'contains') return text.includes(needle);
  if (operator === 'equals') return text === needle;
  if (operator === 'starts_with') return text.startsWith(needle);
  return false;
}

const fieldType = (entity, key) => ENTITY_SCHEMA[entity].filterFields.find((field) => field.key === key)?.type ?? 'text';

/**
 * One page of an entity's records, after the conditions. Conditions on a field
 * or operator that is not allowlisted are ignored. The page is clamped into
 * range by paginate.
 * @param {{entity: string, conditions?: Array<{field: string, operator: string, value: string}>, page?: number}} query
 * @returns {Promise<{columns: object[], rows: object[], pagination: {page: number, pageCount: number, pageSize: number, total: number}}>}
 */
export async function queryEntity({entity, conditions = [], page = 1} = {}) {
  await mockLatency();
  const schema = schemaOf(entity);
  const allowed = ALLOWED_FIELDS[entity];
  const applied = (Array.isArray(conditions) ? conditions : []).filter(
    (condition) => allowed.includes(condition?.field) && ALLOWED_OPERATORS.includes(condition?.operator)
  );
  const matching = rowsOf(entity).filter((row) =>
    applied.every((condition) => matches(row, condition, fieldType(entity, condition.field)))
  );
  const {rows, page: current, pageCount, total} = paginate(matching, page, PAGE_SIZE);
  return {
    entity,
    columns: schema.columns.map((column) => ({...column})),
    rows: rows.map((row) => ({...row})),
    pagination: {page: current, pageCount, pageSize: PAGE_SIZE, total}
  };
}

// Form values as the service stores them: text is trimmed, toggles are booleans,
// numeric fields are numbers or null.
function normalise(entity, values) {
  const schema = schemaOf(entity);
  const numeric = new Set(schema.numeric);
  const out = {};
  for (const field of schema.form) {
    const raw = values?.[field.name];
    if (field.type === 'toggle') {
      out[field.name] = raw === true || raw === 'true';
    } else if (numeric.has(field.name)) {
      out[field.name] = isBlank(raw) ? null : Number(String(raw).trim());
    } else {
      out[field.name] = raw === undefined || raw === null ? '' : String(raw).trim();
    }
  }
  return out;
}

const sameText = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

/**
 * Saves a record. Results: `{ok: true, id}`, or `{ok: false, code, field}` where
 * code is `required` (a required field is blank), `invalid` (a numeric field holds
 * text that is not a number), `duplicate` (another record has
 * the same id or name; `field` names which), or `notFound` (an edit whose record
 * matches no id). The page turns the code into its message.
 *
 * An edit finds its record by `recordId`, the id the record had when it was
 * opened, so the identity field (widget key, intent id, ...) can be renamed. When
 * `recordId` is absent the identity value in `values` is the id.
 * @param {{entity: string, values: object, mode: 'new'|'edit', recordId?: string|null}} request
 */
export async function saveRecord({entity, values, mode, recordId = null} = {}) {
  await mockLatency();
  const schema = schemaOf(entity);
  const clean = normalise(entity, values);
  for (const field of schema.form) {
    if (field.required && isBlank(clean[field.name])) return {ok: false, code: 'required', field: field.name};
  }
  for (const name of schema.numeric) {
    if (clean[name] !== null && !Number.isFinite(clean[name])) return {ok: false, code: 'invalid', field: name};
  }
  const rows = rowsOf(entity);
  const id = String(clean[schema.idField]);

  if (mode === 'edit') {
    const from = typeof recordId === 'string' && recordId !== '' ? recordId : id;
    const index = rows.findIndex((row) => row.id === from);
    if (index < 0) return {ok: false, code: 'notFound', field: schema.idField};
    if (id !== from && rows.some((row) => row.id === id)) {
      return {ok: false, code: 'duplicate', field: schema.idField};
    }
    if (rows.some((row, other) => other !== index && sameText(row.name, clean.name))) {
      return {ok: false, code: 'duplicate', field: 'name'};
    }
    rows[index] = {...rows[index], ...clean, id};
    return {ok: true, id};
  }

  if (rows.some((row) => row.id === id || sameText(row.name, clean.name))) {
    const field = rows.some((row) => row.id === id) ? schema.idField : 'name';
    return {ok: false, code: 'duplicate', field};
  }
  rows.unshift({...clean, id});
  return {ok: true, id};
}

/**
 * Deletes one record.
 * @param {{entity: string, id: string}} request
 * @returns {Promise<{ok: true} | {ok: false, code: 'notFound'}>}
 */
export async function deleteRecord({entity, id} = {}) {
  await mockLatency();
  const rows = rowsOf(entity);
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) return {ok: false, code: 'notFound'};
  rows.splice(index, 1);
  return {ok: true};
}
