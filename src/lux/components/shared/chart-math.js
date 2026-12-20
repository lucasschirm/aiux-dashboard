// Pure geometry helpers for the SVG charts. Every function returns finite
// numbers for any input (empty, single point, all equal, negative, huge).

const finite = (values) => (values ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));

/** [min, max] of the finite values, [0, 0] when there are none. */
export function extent(values) {
  const list = finite(values);
  if (!list.length) return [0, 0];
  return [Math.min(...list), Math.max(...list)];
}

/** Linear scale; a zero-width domain maps every value to the range midpoint. */
export function linearScale([d0, d1], [r0, r1]) {
  const span = d1 - d0;
  if (!Number.isFinite(span) || span === 0) {
    const mid = (r0 + r1) / 2;
    return () => mid;
  }
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** Axis ticks from 0 to at least max. Exact steps when max divides evenly. */
export function niceTicks(max, count = 4) {
  if (!Number.isFinite(max) || max <= 0 || count < 1) return [0];
  let step = max / count;
  if (!Number.isInteger(step)) {
    const magnitude = 10 ** Math.floor(Math.log10(step));
    step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= step);
  }
  const ticks = [];
  for (let i = 0; i <= count; i += 1) ticks.push(Number((step * i).toFixed(10)));
  return ticks;
}

function points(values, {width, height, pad = 0}) {
  const list = finite(values);
  if (!list.length) return [];
  const [min, max] = extent(list);
  const y = linearScale([min, max], [height - pad, pad]);
  if (list.length === 1) return [[pad, y(list[0])], [width - pad, y(list[0])]];
  const x = linearScale([0, list.length - 1], [pad, width - pad]);
  return list.map((v, i) => [x(i), y(v)]);
}

const round = (n) => Math.round(n * 100) / 100;

/** SVG path for a polyline through the values, '' when there are none. */
export function linePath(values, box) {
  return points(values, box)
    .map(([px, py], i) => `${i ? 'L' : 'M'}${round(px)} ${round(py)}`)
    .join(' ');
}

/** Closed SVG path under the polyline down to the box bottom. */
export function areaPath(values, box) {
  const pts = points(values, box);
  if (!pts.length) return '';
  const bottom = box.height;
  return `${linePath(values, box)} L${round(pts.at(-1)[0])} ${bottom} L${round(pts[0][0])} ${bottom} Z`;
}

/** value / total as a percentage clamped to [0, 100]; 0 when total <= 0. */
export function clampPct(value, total) {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.max(0, (value / total) * 100));
}
