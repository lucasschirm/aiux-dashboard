// The fixed "now" of the mock data. Never Date.now(): SSR, the client and the
// tests must agree on every timestamp.
export const MOCK_NOW = '2026-12-18T06:41:22Z';

const NOW_MS = Date.parse(MOCK_NOW);

/** ISO timestamp `minutes` before MOCK_NOW, whole seconds, UTC. */
export function minutesBefore(minutes) {
  return new Date(NOW_MS - minutes * 60_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}
