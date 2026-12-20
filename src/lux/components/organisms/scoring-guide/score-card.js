// Ranking arithmetic for one card, as described in the Feed board's "How
// scoring works" guide. Pure functions with no imports, so node:test can run
// them outside the browser.

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// A signal is a 0-10 score. A missing or non-numeric signal takes the fallback.
const signal = (value, fallback) => (Number.isFinite(value) ? clamp(value, 0, 10) : fallback);

/**
 * Time sensitivity (0-10) from the days left before the deadline. No deadline
 * (or a non-numeric value) counts as the lowest tier.
 * @param {number} days
 * @returns {number}
 */
export function timeSensitivity(days) {
  if (!Number.isFinite(days)) return 4;
  if (days <= 1) return 10;
  if (days <= 3) return 8;
  if (days <= 7) return 6;
  return 4;
}

/**
 * Fatigue penalty from the number of exposures without engagement.
 * @param {number} exposures
 * @returns {number} 0, 5, 10, 20 or 30
 */
export function fatiguePenalty(exposures) {
  if (!Number.isFinite(exposures) || exposures <= 2) return 0;
  if (exposures <= 4) return 5;
  if (exposures <= 6) return 10;
  if (exposures <= 9) return 20;
  return 30;
}

/**
 * Scores one card. The core score weights importance x5, intent x2 and time
 * sensitivity x3 (capped at 100). Fatigue applies unless the card is exempt:
 * importance 8 or more, or time sensitivity 8 or more. The final score adds
 * the strategic boost and is bounded to 0-100.
 * @param {{importance: number, intent?: number, time: number, exposures?: number, boost?: number}} card
 * @returns {{core: number, fatigue: number, boost: number, final: number, exempt: boolean}}
 */
export function scoreCard({importance, intent = 5, time, exposures = 0, boost = 0}) {
  const imp = signal(importance, 0);
  const int = signal(intent, 5);
  const tim = signal(time, 0);
  const strategic = Number.isFinite(boost) ? boost : 0;
  const core = Math.min(100, imp * 5 + int * 2 + tim * 3);
  const exempt = imp >= 8 || tim >= 8;
  const fatigue = exempt ? 0 : fatiguePenalty(exposures);
  const final = clamp(core - fatigue + strategic, 0, 100);
  return {core, fatigue, boost: strategic, final, exempt};
}
