import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {formatValue} from './format.js';

const en = {locale: 'en-US'};

describe('formatValue', () => {
  it('formats grouped numbers', () => {
    assert.equal(formatValue(1822, 'number', en), '1,822');
    assert.equal(formatValue(1234567890, 'integer', en), '1,234,567,890');
  });
  it('formats fractions as percentages with one decimal', () => {
    assert.equal(formatValue(0.342, 'percent', en), '34.2%');
    assert.equal(formatValue(0.34, 'percent', en), '34%');
    assert.equal(formatValue(0.89, 'percent', {...en, digits: 1}), '89.0%');
    assert.equal(formatValue(0.342, 'percent', {...en, digits: 0}), '34%');
  });
  it('formats points', () => {
    assert.equal(formatValue(0.6, 'points', en), '0.6 pt');
  });
  it('formats currency', () => {
    assert.equal(formatValue(184.2, 'currency', en), '$184.20');
  });
  it('formats compact numbers', () => {
    assert.equal(formatValue(3100000, 'compact', en), '3.1M');
  });
  it('formats durations from milliseconds', () => {
    assert.equal(formatValue(182, 'duration', en), '182 ms');
    assert.equal(formatValue(6800, 'duration', en), '6.8 s');
    assert.equal(formatValue(64000, 'duration', en), '1m 04s');
  });
  it('formats ISO dates in UTC', () => {
    assert.equal(formatValue('2026-12-18T06:40:00Z', 'date', en), 'Dec 18, 2026');
    assert.equal(formatValue('2026-12-18T06:40:00Z', 'time', en), '6:40 AM');
  });
  it('renders missing values as an em dash', () => {
    assert.equal(formatValue(null), '—');
    assert.equal(formatValue(undefined), '—');
    assert.equal(formatValue(NaN), '—');
    assert.equal(formatValue('not-a-date', 'date', en), '—');
  });
  it('passes strings through for number formats', () => {
    assert.equal(formatValue('1,822', 'number', en), '1,822');
  });
});
