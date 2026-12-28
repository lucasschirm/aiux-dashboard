// Pure routing rules for the incident pages. No AIUX or lit imports, so node:test
// can run them.

/** The list's query when the URL has no `query` parameter: active incidents. */
export const DEFAULT_QUERY = 'active=true';

// The URL value that means "no filter at all". An empty query cannot be
// distinguished from the default in the URL, so "all" stands for it.
const ALL = 'all';

const RECORD_ID = /^[0-9a-f]{32}$/;
const NEW_RECORD = '-1';
const TABLE = /^[a-z0-9_]+$/;

/**
 * The list query for a `query` URL parameter.
 * @param {string} param
 * @returns {string}
 */
export function toListQuery(param) {
  if (param === ALL) return '';
  if (param === '' || param === undefined || param === null) return DEFAULT_QUERY;
  return param;
}

/**
 * The `query` URL parameter for a list query. Inverse of toListQuery.
 * @param {string} query
 * @returns {string}
 */
export function toQueryParam(query) {
  if (query === DEFAULT_QUERY) return '';
  if (query === '' || query === undefined || query === null) return ALL;
  return query;
}

/**
 * True for a 32-character lowercase sys_id, or '-1' (a new record).
 * @param {string} id
 * @returns {boolean}
 */
export function isRecordId(id) {
  return typeof id === 'string' && (id === NEW_RECORD || RECORD_ID.test(id));
}

/**
 * The classic list URL for a table. `query` is either an encoded query, or a ready
 * parameter string (`sysparm_…=…`), as the record header's History > List passes.
 * @param {string} table
 * @param {string} [query]
 * @returns {string}
 */
export function classicListHref(table, query) {
  const path = `/${encodeURIComponent(table)}_list.do`;
  if (!query) return path;
  return query.startsWith('sysparm_') ? `${path}?${query}` : `${path}?sysparm_query=${encodeURIComponent(query)}`;
}

/**
 * What a server action's redirect should do on the list page: open a record,
 * refresh this list, or leave for a platform URL. Relative URLs resolve from the
 * instance root, not from the app's base path.
 * @param {{type?: string, url?: string, type_metadata?: {table?: string, sys_id?: string}}} [redirect]
 * @returns {{record: object} | {refresh: true} | {href: string} | null}
 */
export function redirectTarget(redirect) {
  const {table, sys_id: sysId} = redirect?.type_metadata ?? {};
  if (redirect?.type === 'TABLE' && table && sysId) {
    return {record: {referenceTable: table, referenceSysId: sysId}};
  }
  if (redirect?.type === 'LIST' && table && TABLE.test(table)) {
    return table === 'incident' ? {refresh: true} : {href: `/${table}_list.do`};
  }
  const url = redirect?.url?.trim();
  if (!url) return null;
  return {href: /^(\/|[a-z][a-z0-9+.-]*:)/i.test(url) ? url : `/${url}`};
}

/**
 * Where a record link or row click should go.
 * - An incident with a valid id opens the app form at `/incidents/<id>`.
 * - Any other record opens its classic form (`/<table>.do?sys_id=`) in a new tab,
 *   because the app has no form for that table.
 * - A middle or modifier click (`isPrimaryClick === false`) always opens in a new tab.
 * @param {{referenceTable?: string, referenceSysId?: string, listTable?: string,
 *   listSysId?: string, isPrimaryClick?: boolean}} detail
 * @returns {{path: string, newTab: boolean} | {href: string, newTab: boolean} | null}
 */
export function recordTarget(detail = {}) {
  const table = detail.referenceTable || detail.listTable;
  const id = detail.referenceSysId || detail.listSysId;
  if (!table || !id || !TABLE.test(table)) return null;
  const newTab = detail.isPrimaryClick === false;
  if (table === 'incident') {
    return isRecordId(id) ? {path: `/incidents/${id}`, newTab} : null;
  }
  return {href: `/${table}.do?sys_id=${encodeURIComponent(id)}`, newTab: true};
}
