/**
 * Sets the document title. Pages call it from firstUpdated (WCAG 2.4.2).
 * No-op where there is no document (server rendering).
 * @param {string} title
 */
export function setDocumentTitle(title) {
  if (typeof document === 'undefined') return;
  document.title = String(title ?? '');
}
