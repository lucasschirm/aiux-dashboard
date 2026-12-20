// Seeded generator (mulberry32). The same seed gives the same sequence, so the
// mock datasets are identical on the server, in the browser and in tests.

/**
 * @param {number} seed
 * @returns {{next(): number, int(min: number, max: number): number, pick<T>(items: T[]): T}}
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    }
  };
}
