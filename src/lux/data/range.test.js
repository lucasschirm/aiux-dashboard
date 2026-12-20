import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_RANGE_TOKEN,
  RANGE_TOKENS,
  rangeDays,
  rangeFromParam,
  rangePresets,
  rangeToParam
} from './range.js';
import {MOCK_NOW} from './mock/now.js';

describe('range tokens', () => {
  it('lists the five app presets with last-28 as the default', () => {
    assert.deepEqual(RANGE_TOKENS, ['last-7', 'last-14', 'last-28', 'last-60', 'last-90']);
    assert.equal(DEFAULT_RANGE_TOKEN, 'last-28');
  });
});

describe('rangeFromParam', () => {
  it('computes a token range ending on the day of now', () => {
    assert.deepEqual(rangeFromParam('last-7'), {
      start: '2026-12-12',
      end: '2026-12-18',
      dynamicTimeRange: 'last-7'
    });
  });
  it('matches the fixture window for last-28', () => {
    assert.deepEqual(rangeFromParam('last-28'), {
      start: '2026-11-21',
      end: '2026-12-18',
      dynamicTimeRange: 'last-28'
    });
  });
  it('normalises the legacy <n>d spelling', () => {
    assert.deepEqual(rangeFromParam('28d'), rangeFromParam('last-28'));
  });
  it('accepts an explicit date span with an empty token', () => {
    assert.deepEqual(rangeFromParam('2026-10-01..2026-10-31'), {
      start: '2026-10-01',
      end: '2026-10-31',
      dynamicTimeRange: ''
    });
  });
  it('rejects impossible dates, reversed spans and overlong spans', () => {
    const fallback = rangeFromParam('last-28');
    assert.deepEqual(rangeFromParam('2026-13-40..x'), fallback);
    assert.deepEqual(rangeFromParam('2026-12-18..2026-12-01'), fallback);
    assert.deepEqual(rangeFromParam('2024-01-01..2026-12-31'), fallback);
  });
  it('falls back to last-28 for unknown tokens and empty input', () => {
    const fallback = rangeFromParam('last-28');
    assert.deepEqual(rangeFromParam('last-5'), fallback);
    assert.deepEqual(rangeFromParam(''), fallback);
    assert.deepEqual(rangeFromParam(undefined), fallback);
  });
  it('uses the given now for the window', () => {
    assert.equal(rangeFromParam('last-7', '2026-01-10T12:00:00Z').end, '2026-01-10');
  });
  it('defaults now to MOCK_NOW', () => {
    assert.equal(MOCK_NOW, '2026-12-18T06:41:22Z');
    assert.equal(rangeFromParam('last-90').end, '2026-12-18');
  });
});

describe('rangeToParam', () => {
  it('returns the token when dynamicTimeRange is a known token', () => {
    assert.equal(
      rangeToParam({start: '2026-11-21', end: '2026-12-18', dynamicTimeRange: 'last-28'}),
      'last-28'
    );
  });
  it('normalises a legacy token before returning it', () => {
    assert.equal(rangeToParam({start: '', end: '', dynamicTimeRange: '28d'}), 'last-28');
  });
  it('returns the explicit span for a custom range', () => {
    assert.equal(
      rangeToParam({start: '2026-10-01', end: '2026-10-31', dynamicTimeRange: ''}),
      '2026-10-01..2026-10-31'
    );
  });
  it('returns empty text when neither a token nor valid dates are present', () => {
    assert.equal(rangeToParam({start: 'x', end: '2026-10-31', dynamicTimeRange: 'last-5'}), '');
    assert.equal(rangeToParam({}), '');
    assert.equal(rangeToParam(undefined), '');
  });
  it('round-trips through rangeFromParam', () => {
    for (const token of RANGE_TOKENS) {
      const range = rangeFromParam(token);
      assert.equal(rangeToParam(range), token);
    }
    const span = rangeFromParam('2026-10-01..2026-10-31');
    assert.equal(rangeToParam(span), '2026-10-01..2026-10-31');
  });
});

describe('rangePresets', () => {
  it('builds one preset per token with the page labels', () => {
    const labels = {
      'last-7': 'Last 7 days',
      'last-14': 'Last 14 days',
      'last-28': 'Last 28 days',
      'last-60': 'Last 60 days',
      'last-90': 'Last 90 days'
    };
    const presets = rangePresets(labels);
    assert.deepEqual(
      presets.map((p) => p.id),
      RANGE_TOKENS
    );
    assert.deepEqual(presets[2], {
      id: 'last-28',
      label: 'Last 28 days',
      payload: {start: '2026-11-21', end: '2026-12-18'}
    });
  });
  it('uses the token as label when no label is given', () => {
    assert.equal(rangePresets({})[0].label, 'last-7');
  });
});

describe('rangeDays', () => {
  it('counts both ends of the span', () => {
    assert.equal(rangeDays({start: '2026-11-21', end: '2026-12-18'}), 28);
    assert.equal(rangeDays({start: '2026-12-18', end: '2026-12-18'}), 1);
  });
  it('returns 0 for invalid or reversed ranges', () => {
    assert.equal(rangeDays({start: 'x', end: '2026-12-18'}), 0);
    assert.equal(rangeDays({start: '2026-12-18', end: '2026-12-01'}), 0);
  });
});
