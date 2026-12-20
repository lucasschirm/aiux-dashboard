// URL ⇄ state for route pages. Pure: no AIUX or lit imports, so it runs in the
// server loader and under node:test.

/**
 * @typedef {{type: 'string'|'int'|'enum'|'bool'|'list', default: any,
 *   values?: string[], min?: number, max?: number,
 *   normalize?: (value: string) => string|null|undefined}} UrlField
 * `normalize` (string fields only) returns the canonical spelling of a valid
 * value, or null/undefined for an invalid one, which then reads as the default.
 * It keeps a hand-edited value (`sort=nope:up`) from being written back to the
 * URL by the next push.
 * @typedef {Record<string, UrlField>} UrlSchema
 */

function ownValue(query, key) {
  if (!query || !Object.prototype.hasOwnProperty.call(query, key)) return undefined;
  const value = query[key];
  return Array.isArray(value) ? value[0] : value;
}

function copyDefault(value) {
  return Array.isArray(value) ? [...value] : value;
}

function parseField(raw, field) {
  const fallback = copyDefault(field.default);
  if (raw === undefined || raw === null) return fallback;
  switch (field.type) {
    case 'string': {
      if (!field.normalize) return String(raw);
      const value = field.normalize(String(raw));
      return value === null || value === undefined ? fallback : String(value);
    }
    case 'enum':
      return (field.values ?? []).includes(raw) ? raw : fallback;
    case 'int': {
      const text = String(raw).trim();
      if (!/^-?\d+$/.test(text)) return fallback;
      let value = Number(text);
      if (!Number.isSafeInteger(value)) {
        // Too large to represent exactly: out of range, not malformed.
        return value > 0 && field.max !== undefined ? field.max : fallback;
      }
      if (field.min !== undefined && value < field.min) value = field.min;
      if (field.max !== undefined && value > field.max) value = field.max;
      return value;
    }
    case 'bool':
      if (raw === 'true' || raw === '1') return true;
      if (raw === 'false' || raw === '0') return false;
      return fallback;
    case 'list': {
      const items = [];
      for (const part of String(raw).split(',')) {
        const item = part.trim();
        if (!item || items.includes(item)) continue;
        if (field.values && !field.values.includes(item)) continue;
        items.push(item);
      }
      return items.length ? items : fallback;
    }
    default:
      return fallback;
  }
}

/**
 * Reads the URL query into a state object with every schema key present.
 * Invalid values fall back to the field's default; an int outside min/max is
 * clamped to that bound.
 * @param {Record<string, string>|undefined} query
 * @param {UrlSchema} schema
 * @returns {Record<string, any>}
 */
export function readUrlState(query, schema) {
  const state = {};
  for (const [key, field] of Object.entries(schema)) {
    state[key] = parseField(ownValue(query, key), field);
  }
  return state;
}

function sameValue(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => item === b[index]);
  }
  return a === b;
}

function serialise(value) {
  if (Array.isArray(value)) return value.join(',');
  return String(value);
}

/**
 * Writes a state object as URL query parameters. Keys equal to their default
 * are omitted, and so is a null value (an absent key reads back as the default,
 * so a null state is only exact when the default is null). Inverse of
 * readUrlState for valid states.
 * @param {Record<string, any>} state
 * @param {UrlSchema} schema
 * @returns {Record<string, string>}
 */
export function toUrlQuery(state, schema) {
  const query = {};
  for (const [key, field] of Object.entries(schema)) {
    const value = state?.[key];
    if (value === undefined || value === null || sameValue(value, field.default)) continue;
    const text = serialise(value);
    if (text !== '') query[key] = text;
  }
  return query;
}
