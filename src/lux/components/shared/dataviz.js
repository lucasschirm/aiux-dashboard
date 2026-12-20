// Data-visualisation tokens (validated categorical, sequential and status
// palettes from docs/design/canvas/lux.css). light-dark() follows the
// color-scheme the platform sets for [data-theme], so one declaration serves
// both themes. Include `datavizTokens` in a component's static styles.
import {css} from 'lit';

export const datavizTokens = css`
  :host {
    --dbp-series-1: light-dark(#2a78d6, #3987e5);
    --dbp-series-2: light-dark(#eb6834, #d95926);
    --dbp-series-3: light-dark(#1baf7a, #199e70);
    --dbp-series-4: light-dark(#eda100, #c98500);
    --dbp-series-5: light-dark(#e87ba4, #d55181);
    --dbp-series-6: light-dark(#008300, #008300);
    --dbp-series-7: light-dark(#6250d6, #9085e9);
    --dbp-series-8: light-dark(#e34948, #e66767);
    --dbp-seq-250: light-dark(#86b6ef, #184f95);
    --dbp-seq-350: light-dark(#5598e7, #1c5cab);
    --dbp-seq-450: light-dark(#2a78d6, #2a78d6);
    --dbp-seq-550: light-dark(#1c5cab, #5598e7);
    --dbp-seq-650: light-dark(#104281, #86b6ef);
    --dbp-status-good: #0ca30c;
    --dbp-status-warning: #fab219;
    --dbp-status-serious: #ec835a;
    --dbp-status-critical: #d03b3b;
    --dbp-viz-surface: light-dark(#fcfcfb, #1e1e1c);
    --dbp-viz-grid: light-dark(#e1e0d9, #2c2c2a);
    --dbp-viz-axis: light-dark(#c3c2b7, #383835);
    --dbp-viz-muted: light-dark(#6e6d68, #9a9890);
  }
`;

export const SERIES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `var(--dbp-series-${n})`);
export const SEQ = {
  250: 'var(--dbp-seq-250)',
  350: 'var(--dbp-seq-350)',
  450: 'var(--dbp-seq-450)',
  550: 'var(--dbp-seq-550)',
  650: 'var(--dbp-seq-650)'
};
export const TONES = ['success', 'warning', 'serious', 'error', 'info', 'neutral', 'primary'];

const TONE_VARS = {
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  serious: 'var(--dbp-status-serious)',
  error: 'var(--color-error)',
  info: 'var(--color-info)',
  neutral: 'var(--color-base-300)',
  primary: 'var(--color-primary)',
  good: 'var(--dbp-status-good)',
  critical: 'var(--dbp-status-critical)',
  muted: 'var(--dbp-viz-muted)'
};

/**
 * CSS colour for a tone name, a series name (`series-3`) or a sequential
 * step (`seq-450`). Unknown names fall back to series-1.
 */
export function toneVar(tone) {
  if (TONE_VARS[tone]) return TONE_VARS[tone];
  const series = /^series-([1-8])$/.exec(tone ?? '');
  if (series) return SERIES[Number(series[1]) - 1];
  const seq = /^seq-(250|350|450|550|650)$/.exec(tone ?? '');
  if (seq) return SEQ[seq[1]];
  return SERIES[0];
}

const MARK_VARS = {
  success: 'var(--dbp-status-good)',
  good: 'var(--dbp-status-good)',
  warning: 'var(--dbp-status-warning)',
  serious: 'var(--dbp-status-serious)',
  error: 'var(--dbp-status-critical)',
  critical: 'var(--dbp-status-critical)',
  info: 'var(--dbp-series-1)',
  neutral: 'var(--color-base-300)',
  primary: 'var(--color-primary)',
  muted: 'var(--dbp-viz-muted)'
};

/**
 * Fill/stroke colour for a data mark (bar, segment, line, ring). Status
 * tones use the status palette (bright marks that pass 3:1 against both
 * surfaces); series-n and seq-n pass through. Use toneVar() for text.
 */
export function markTone(tone) {
  if (MARK_VARS[tone]) return MARK_VARS[tone];
  return toneVar(tone);
}
