import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRandom} from './random.js';

describe('createRandom', () => {
  it('gives the same sequence for the same seed', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    const first = Array.from({length: 5}, () => a.next());
    const second = Array.from({length: 5}, () => b.next());
    assert.deepEqual(first, second);
  });
  it('gives different sequences for different seeds', () => {
    assert.notDeepEqual(
      Array.from({length: 3}, () => createRandom(1).next()),
      Array.from({length: 3}, () => createRandom(2).next())
    );
  });
  it('keeps next() in [0, 1)', () => {
    const random = createRandom(7);
    for (let i = 0; i < 1000; i += 1) {
      const value = random.next();
      assert.ok(value >= 0 && value < 1, `out of range: ${value}`);
    }
  });
  it('keeps int(min, max) inside both bounds, inclusive', () => {
    const random = createRandom(99);
    const seen = new Set();
    for (let i = 0; i < 1000; i += 1) {
      const value = random.int(1, 3);
      assert.ok(Number.isInteger(value) && value >= 1 && value <= 3, `bad int ${value}`);
      seen.add(value);
    }
    assert.deepEqual([...seen].sort(), [1, 2, 3]);
  });
  it('picks an item from the list', () => {
    const random = createRandom(3);
    const items = ['x', 'y', 'z'];
    for (let i = 0; i < 100; i += 1) assert.ok(items.includes(random.pick(items)));
  });
});
