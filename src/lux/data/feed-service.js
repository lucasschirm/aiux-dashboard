// Feed service: answers the Feed page's query from the in-memory mock dataset.
// Async, and awaits mockLatency() once per call. Read-only, so it registers no store.
import {mockLatency} from './mock/latency.js';
import {directory, feedFor, recentUsers, simulatorConfig, userValues} from './feed-mock.js';

const RECENT_COUNT = 6;

/**
 * Loads the Feed page data for one preview.
 *
 * `user` is a directory value. An empty value, or one not in the directory, shows
 * the signed-in user's own feed. An unknown value also sets `preview.unknown`, so
 * callers can tell that the requested user was not found.
 *
 * @param {{user?: string}} [query]
 * @returns {Promise<{
 *   intent: {available: boolean},
 *   preview: {user: string|null, unknown: boolean},
 *   directory: {value: string, label: string, description: string}[],
 *   recentUsers: {value: string, name: string, email: string, lastSeen: string}[],
 *   feed: {items: object[]},
 *   ranking: {activity: string},
 *   guide: {simulator: object}
 * }>}
 */
export async function loadFeed({user = ''} = {}) {
  await mockLatency();
  const requested = typeof user === 'string' ? user : '';
  const known = requested !== '' && userValues().includes(requested);
  const previewUser = known ? requested : null;
  return {
    // Intent matching is off while a user is previewed: the personalization service has no match for them.
    intent: {available: previewUser === null},
    preview: {user: previewUser, unknown: requested !== '' && !known},
    directory: directory(),
    recentUsers: recentUsers(RECENT_COUNT),
    feed: {items: feedFor(previewUser)},
    ranking: {activity: 'light'},
    guide: {simulator: simulatorConfig()}
  };
}
