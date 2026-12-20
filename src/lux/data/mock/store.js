// In-memory state that mutations change (saved views, admin records, scores).
// Each service registers a reset function; tests call resetMockStore() to get
// the seeded data back.
import {resetMockLatency} from './latency.js';

const resets = [];

/**
 * @param {() => void} reset restores the service's in-memory state
 */
export function registerStore(reset) {
  if (typeof reset !== 'function') throw new TypeError('registerStore needs a reset function');
  resets.push(reset);
}

/** Resets every registered store and the latency sequence. */
export function resetMockStore() {
  for (const reset of resets) reset();
  resetMockLatency();
}
