// Paging, sorting and text matching for mock result sets. Pure.

/**
 * Returns one page of rows. The page is clamped into 1..pageCount; an empty
 * result has one page.
 * @template T
 * @param {T[]} rows
 * @param {number} page
 * @param {number} pageSize
 * @returns {{rows: T[], page: number, pageCount: number, total: number}}
 */
export function paginate(rows, page, pageSize) {
  const size = Math.max(1, Math.floor(pageSize));
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const requested = Number.isFinite(page) ? Math.floor(page) : 1;
  const current = Math.min(Math.max(requested, 1), pageCount);
  const start = (current - 1) * size;
  return {rows: rows.slice(start, start + size), page: current, pageCount, total};
}

// One collator for the whole module: the same order on the server and in the
// browser, numeric runs compare by value ("item2" before "item10").
const COLLATOR = new Intl.Collator('en', {numeric: true, sensitivity: 'base'});

const isMissing = (value) =>
  value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value));

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return COLLATOR.compare(String(a), String(b));
}

/**
 * Stable sort by one key. Does not mutate the input. Null and undefined values
 * (or NaN) sort last in both directions. Strings use a fixed collator
 * (numeric, case-insensitive), so the order does not depend on the host.
 * @template T
 * @param {T[]} rows
 * @param {string} key
 * @param {'asc'|'desc'} dir
 * @returns {T[]}
 */
export function sortRows(rows, key, dir) {
  const sign = dir === 'desc' ? -1 : 1;
  return rows
    .map((row, index) => ({row, index}))
    .sort((a, b) => {
      const av = a.row[key];
      const bv = b.row[key];
      const aMissing = isMissing(av);
      const bMissing = isMissing(bv);
      if (aMissing || bMissing) {
        if (aMissing && bMissing) return a.index - b.index;
        return aMissing ? 1 : -1;
      }
      const order = compareValues(av, bv) * sign;
      return order !== 0 ? order : a.index - b.index;
    })
    .map(({row}) => row);
}

/**
 * Case-insensitive substring match on any of the keys. The query is trimmed;
 * an empty query matches every row.
 * @param {Record<string, unknown>} row
 * @param {string[]} keys
 * @param {string} query
 * @returns {boolean}
 */
export function matchesText(row, keys, query) {
  const needle = String(query ?? '').trim().toLowerCase();
  if (!needle) return true;
  return keys.some((key) => String(row[key] ?? '').toLowerCase().includes(needle));
}
