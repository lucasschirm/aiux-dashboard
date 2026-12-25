import {isServer} from 'lit';
import {navigate} from '@servicenow/aiux/aiux-client';
import {recordTarget} from './view-model.js';

/**
 * Opens a record from a list or form event: an incident in this app, any other
 * record in its classic form in a new tab. A no-op on the server, and for an
 * event that names no record.
 * @param {Parameters<typeof recordTarget>[0]} detail
 * @param {string} basePath the app's base path, for new-tab links only
 * @param {{replace?: boolean}} [options] replace the history entry (in-app only)
 */
export function openRecord(detail, basePath, {replace = false} = {}) {
  if (isServer) return;
  const target = recordTarget(detail);
  if (!target) return;
  if (target.newTab) {
    const url = target.href ?? `${basePath}${target.path}`;
    window.open(url, '_blank', 'noopener');
    return;
  }
  navigate(target.path, {replace});
}
