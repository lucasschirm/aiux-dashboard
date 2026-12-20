// Keeps only the newest of several overlapping async calls. Pure.

/**
 * Returns a runner. Each call is tagged; when it settles it resolves with
 * `{current, value}`, where `current` is false if a later call started before
 * it settled, or if `invalidate()` was called after it started. A stale
 * rejection resolves `{current: false}`; a current rejection rejects, so the
 * caller can show the failure.
 *
 * `invalidate()` makes every pending call stale at once (used when data is
 * replaced from outside, such as a Back navigation).
 * @returns {{
 *   <T>(promise: Promise<T>): Promise<{current: boolean, value: T}>,
 *   invalidate(): void
 * }}
 */
export function createLatest() {
  let last = 0;
  const run = (promise) => {
    const id = ++last;
    const isCurrent = () => id === last;
    return Promise.resolve(promise).then(
      (value) => ({current: isCurrent(), value}),
      (error) => {
        if (isCurrent()) throw error;
        return {current: false, value: undefined};
      }
    );
  };
  run.invalidate = () => {
    last += 1;
  };
  return run;
}
