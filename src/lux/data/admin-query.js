// The `query` URL parameter of the Admin page: field filter conditions.
// Each condition is `field:operator:value`, each part encodeURIComponent-ed,
// and conditions are joined by `;`. Pure: no AIUX imports, and decoding never
// throws, whatever the URL holds.

const VALUELESS_PREFIX = 'is_';

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

/**
 * Serialises conditions for the URL. A condition without a field or operator
 * is skipped, so the output always decodes back.
 * @param {Array<{field?: string, operator?: string, value?: string}>} conditions
 * @returns {string}
 */
export function encodeConditions(conditions) {
  if (!Array.isArray(conditions)) return '';
  return conditions
    .filter((condition) => typeof condition?.field === 'string' && typeof condition?.operator === 'string')
    .map((condition) => {
      const value = typeof condition.value === 'string' ? condition.value : '';
      return [condition.field, condition.operator, value].map((part) => encodeURIComponent(part)).join(':');
    })
    .join(';');
}

/**
 * Reads the `query` parameter. A part is dropped when it is malformed (not
 * three parts, undecodable, a value missing where the operator needs one), or
 * when its field or operator is not allowlisted.
 * @param {unknown} param The raw parameter value
 * @param {readonly string[]} allowedFields
 * @param {readonly string[]} allowedOperators
 * @returns {Array<{field: string, operator: string, value: string}>}
 */
export function decodeConditions(param, allowedFields, allowedOperators) {
  if (typeof param !== 'string' || param === '') return [];
  const fields = Array.isArray(allowedFields) ? allowedFields : [];
  const operators = Array.isArray(allowedOperators) ? allowedOperators : [];
  const conditions = [];
  for (const part of param.split(';')) {
    if (part === '') continue;
    const pieces = part.split(':');
    if (pieces.length !== 3) continue;
    const [field, operator, value] = pieces.map(safeDecode);
    if (field === null || operator === null || value === null) continue;
    if (!fields.includes(field) || !operators.includes(operator)) continue;
    const valueless = operator.startsWith(VALUELESS_PREFIX);
    if (!valueless && value.trim() === '') continue;
    conditions.push({field, operator, value: valueless ? '' : value});
  }
  return conditions;
}

/**
 * Tab-independent normaliser for the `query` URL field (see url-state.js
 * `normalize`). It keeps only the structurally valid parts (three parts, each
 * decodable) and returns them as written. Allowlisting depends on the tab, so
 * the page re-encodes the conditions of the current tab before it pushes.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeQuery(value) {
  if (typeof value !== 'string') return '';
  const parts = [];
  for (const part of value.split(';')) {
    if (part === '') continue;
    const pieces = part.split(':');
    if (pieces.length !== 3 || pieces.some((piece) => safeDecode(piece) === null)) continue;
    parts.push(part);
  }
  return parts.join(';');
}
