import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {fatiguePenalty, scoreCard, timeSensitivity} from './score-card.js';

describe('fatiguePenalty', () => {
  it('maps exposures to the tiers from the guide', () => {
    assert.equal(fatiguePenalty(0), 0);
    assert.equal(fatiguePenalty(2), 0);
    assert.equal(fatiguePenalty(3), 5);
    assert.equal(fatiguePenalty(4), 5);
    assert.equal(fatiguePenalty(5), 10);
    assert.equal(fatiguePenalty(6), 10);
    assert.equal(fatiguePenalty(7), 20);
    assert.equal(fatiguePenalty(9), 20);
    assert.equal(fatiguePenalty(10), 30);
    assert.equal(fatiguePenalty(14), 30);
  });

  it('treats a missing or non-numeric count as no fatigue', () => {
    assert.equal(fatiguePenalty(undefined), 0);
    assert.equal(fatiguePenalty(Number.NaN), 0);
  });
});

describe('timeSensitivity', () => {
  it('maps days to the time tiers', () => {
    assert.equal(timeSensitivity(0), 10);
    assert.equal(timeSensitivity(1), 10);
    assert.equal(timeSensitivity(2), 8);
    assert.equal(timeSensitivity(3), 8);
    assert.equal(timeSensitivity(4), 6);
    assert.equal(timeSensitivity(7), 6);
    assert.equal(timeSensitivity(8), 4);
    assert.equal(timeSensitivity(30), 4);
    assert.equal(timeSensitivity(Number.NaN), 4);
  });
});

describe('scoreCard', () => {
  it('adds the fatigue penalty for a non-exempt card', () => {
    // importance 4 -> 20, intent 5 -> 10, time 4 -> 12: core 42; 8 exposures -> 20.
    const result = scoreCard({importance: 4, intent: 5, time: 4, exposures: 8});
    assert.deepEqual(result, {core: 42, fatigue: 20, boost: 0, final: 22, exempt: false});
  });

  it('exempts a card with importance 8 or more from fatigue', () => {
    const result = scoreCard({importance: 8, time: 4, exposures: 12});
    assert.equal(result.exempt, true);
    assert.equal(result.fatigue, 0);
    assert.equal(result.final, 62);
  });

  it('exempts a card with time sensitivity 8 or more from fatigue', () => {
    const result = scoreCard({importance: 6, time: 8, exposures: 12});
    assert.equal(result.exempt, true);
    assert.equal(result.fatigue, 0);
  });

  it('does not exempt at importance 7 or time 7', () => {
    assert.equal(scoreCard({importance: 7, time: 7, exposures: 12}).exempt, false);
    assert.equal(scoreCard({importance: 7, time: 7, exposures: 12}).fatigue, 30);
  });

  it('bounds the final score to 0 through 100', () => {
    assert.equal(scoreCard({importance: 2, time: 0, exposures: 14}).final, 0);
    assert.equal(scoreCard({importance: 10, time: 10, exposures: 0, boost: 25}).final, 100);
    assert.equal(scoreCard({importance: 10, time: 10, exposures: 0, boost: 25}).core, 90);
  });

  it('adds the strategic boost after fatigue', () => {
    const result = scoreCard({importance: 4, time: 2, exposures: 8, boost: 10});
    // core 20 + 10 + 6 = 36; fatigue 20; boost 10.
    assert.deepEqual(result, {core: 36, fatigue: 20, boost: 10, final: 26, exempt: false});
  });

  it('treats missing signals as zero and keeps the result finite', () => {
    const result = scoreCard({importance: Number.NaN, time: undefined, exposures: Number.NaN});
    assert.equal(Number.isFinite(result.final), true);
    assert.equal(result.core, 10);
  });
});
