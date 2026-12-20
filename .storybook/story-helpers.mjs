// Helpers for stories, imported as '@playbook/story'. Stories render HTML
// strings (see the aiux-storybook-testing skill), so every attribute value
// must be escaped; arrays and objects go through JSON attributes.

/** Escapes a value for use inside a double-quoted HTML attribute. */
export const attr = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

/** JSON-encodes and escapes a value for an Array/Object property attribute. */
export const json = (value) => attr(JSON.stringify(value ?? null));

export const THEMES = ['light', 'dark'];
