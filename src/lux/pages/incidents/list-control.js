// Pure routing rule for the list's "configure list control" action. No AIUX or lit imports,
// so node:test can run it.

const RECORD_ID = /^[0-9a-f]{32}$/;

/**
 * The classic form URL for an existing list control record, or null when there is none.
 * The packaged list would open the SPA route `/record/sys_ui_list_control/<id>`, which this
 * app does not have, so the page opens this URL instead.
 * @param {string | null | undefined} sysId
 * @returns {string | null}
 */
export function listControlHref(sysId) {
  if (typeof sysId !== 'string' || !RECORD_ID.test(sysId)) return null;
  return `/sys_ui_list_control.do?sys_id=${encodeURIComponent(sysId)}`;
}
