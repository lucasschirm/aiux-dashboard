import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {areaPath, clampPct, extent, linearScale, linePath, niceTicks} from './chart-math.js';

const box = {width: 120, height: 32, pad: 2};
const finite = (path) => !/NaN|Infinity/.test(path);

describe('chart-math', () => {
  it('returns an empty path for no values', () => {
    assert.equal(linePath([], box), '');
    assert.equal(areaPath([], box), '');
  });
  it('returns finite paths for degenerate series', () => {
    for (const values of [[5], [3, 3, 3], [-4, 0, 9], [0, 0], [1e9, 2]]) {
      assert.ok(finite(linePath(values, box)), String(values));
      assert.ok(finite(areaPath(values, box)), String(values));
      assert.ok(linePath(values, box).startsWith('M'));
    }
  });
  it('ignores non-finite values', () => {
    assert.ok(finite(linePath([1, null, NaN, 4], box)));
  });
  it('maps a zero-width domain to the range midpoint', () => {
    assert.equal(linearScale([3, 3], [0, 10])(3), 5);
    assert.equal(linearScale([0, 10], [0, 100])(5), 50);
  });
  it('computes extents', () => {
    assert.deepEqual(extent([3, 1, 2]), [1, 3]);
    assert.deepEqual(extent([]), [0, 0]);
  });
  it('makes nice ticks', () => {
    assert.deepEqual(niceTicks(140), [0, 35, 70, 105, 140]);
    assert.deepEqual(niceTicks(0), [0]);
    assert.ok(niceTicks(97).at(-1) >= 97);
  });
  it('clamps percentages', () => {
    assert.equal(clampPct(5, 0), 0);
    assert.equal(clampPct(5, 10), 50);
    assert.equal(clampPct(15, 10), 100);
    assert.equal(clampPct(-1, 10), 0);
  });
});
