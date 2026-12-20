import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {markTone, toneVar} from './dataviz.js';

describe('dataviz tones', () => {
  it('maps status tones to the status palette for marks', () => {
    assert.equal(markTone('success'), 'var(--dbp-status-good)');
    assert.equal(markTone('warning'), 'var(--dbp-status-warning)');
    assert.equal(markTone('error'), 'var(--dbp-status-critical)');
    assert.equal(markTone('critical'), 'var(--dbp-status-critical)');
  });
  it('passes series and sequential names through', () => {
    assert.equal(markTone('series-3'), 'var(--dbp-series-3)');
    assert.equal(markTone('seq-450'), 'var(--dbp-seq-450)');
    assert.equal(toneVar('series-8'), 'var(--dbp-series-8)');
  });
  it('maps text tones to theme colours and falls back to series-1', () => {
    assert.equal(toneVar('warning'), 'var(--color-warning)');
    assert.equal(toneVar('nope'), 'var(--dbp-series-1)');
    assert.equal(markTone('nope'), 'var(--dbp-series-1)');
  });
});
