import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {formatValue} from './format.js';

// Dates use the runtime zone unless a timeZone is passed. Pin it to a zone that
// is not UTC so the default path is really exercised. Node reads TZ at runtime.
process.env.TZ = 'America/New_York';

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
  it('formats durations of zero, sub-second, just under a minute, and an hour', () => {
    assert.equal(formatValue(0, 'duration', en), '0 ms');
    assert.equal(formatValue(999, 'duration', en), '999 ms');
    assert.equal(formatValue(61000, 'duration', en), '1m 01s');
    assert.equal(formatValue(3_600_000, 'duration', en), '1h 00m');
  });
  it('writes the sign of a negative duration once, in front', () => {
    assert.equal(formatValue(-64000, 'duration', en), '-1m 04s');
    assert.equal(formatValue(-6800, 'duration', en), '-6.8 s');
    assert.equal(formatValue(-182, 'duration', en), '-182 ms');
  });
  it('drops the sign of a duration that rounds to zero', () => {
    assert.equal(formatValue(-0.4, 'duration', en), '0 ms');
    assert.equal(formatValue(-0, 'duration', en), '0 ms');
  });
  it('keeps the en-US duration output unchanged for every unit', () => {
    assert.equal(formatValue(-182, 'duration', en), '-182 ms');
    assert.equal(formatValue(12900, 'duration', en), '12.9 s');
    assert.equal(formatValue(7_200_000, 'duration', en), '2h 00m');
    assert.equal(formatValue(-3_661_000, 'duration', en), '-1h 01m');
  });
  it('localizes duration units and the minus sign for de-DE', () => {
    const de = {locale: 'de-DE'};
    assert.equal(formatValue(6800, 'duration', de), '6,8 Sek.');
    assert.equal(formatValue(64000, 'duration', de), '1 Min. 04 Sek.');
    assert.equal(formatValue(-64000, 'duration', de), '-1 Min. 04 Sek.');
    assert.equal(formatValue(-0.4, 'duration', de), '0 ms');
  });
  it("formats dates and times in the user's time zone by default", () => {
    // 03:40 UTC on Dec 18 is 10:40 PM on Dec 17 in New York.
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'datetime', en), 'Dec 17, 10:40 PM');
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'time', en), '10:40 PM');
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'date', en), 'Dec 17, 2026');
  });
  it('an explicit timeZone overrides the runtime zone', () => {
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'datetime', {...en, timeZone: 'UTC'}), 'Dec 18, 3:40 AM');
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'time', {...en, timeZone: 'Asia/Tokyo'}), '12:40 PM');
  });
  it('datetime-year includes the year', () => {
    assert.equal(formatValue('2025-12-18T05:00:00Z', 'datetime-year', {...en, timeZone: 'UTC'}), 'Dec 18, 2025, 5:00 AM');
  });
  it('shows a date-only ISO string as its calendar day, whatever the zone', () => {
    assert.equal(formatValue('2026-12-18', 'date', en), 'Dec 18, 2026');
  });
  it('date-short shows the month and day, as the calendar day for date-only ISO strings', () => {
    assert.equal(formatValue('2026-12-19', 'date-short', en), 'Dec 19');
    assert.equal(formatValue('2026-12-19', 'date-short', {...en, timeZone: 'Asia/Tokyo'}), 'Dec 19');
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'date-short', en), 'Dec 17');
    assert.equal(formatValue('2026-12-18T03:40:00Z', 'date-short', {...en, timeZone: 'UTC'}), 'Dec 18');
    assert.equal(formatValue('not-a-date', 'date-short', en), '—');
  });
  it('date-short follows the locale', () => {
    const text = formatValue('2026-12-19', 'date-short', {locale: 'de-DE', timeZone: 'UTC'});
    assert.match(text, /19/);
    assert.doesNotMatch(text, /Dec/);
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
