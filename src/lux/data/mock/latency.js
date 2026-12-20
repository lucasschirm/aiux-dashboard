// Test hook for slow services. Every service awaits mockLatency() once per
// call. Stories set a sequence: call n waits sequence[n] ms, and calls past the
// end of the sequence do not wait. The default sequence is empty.

let sequence = [];
let calls = 0;

/**
 * Sets the latency sequence and restarts it from call 0.
 * @param {number[]} values milliseconds per call
 */
export function setMockLatency(values) {
  sequence = Array.isArray(values)
    ? values.map((ms) => (Number.isFinite(ms) && ms > 0 ? ms : 0))
    : [];
  calls = 0;
}

/** Waits for the next call's latency. */
export function mockLatency() {
  const ms = sequence[calls] ?? 0;
  calls += 1;
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Clears the sequence and the call counter. */
export function resetMockLatency() {
  setMockLatency([]);
}
