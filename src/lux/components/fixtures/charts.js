// Board data for the chart organisms, copied from docs/design/canvas
// (Overview "Agent runs per day", Components §5 stacked bars and heatmap).
// Stories only; excluded from the build.

// Overview R3: 28 consecutive UTC days from 2026-11-21.
const RUNS = [79, 89, 97, 87, 71, 45, 42, 85, 102, 105, 95, 99, 57, 52, 92, 107, 111, 104, 97, 61, 54, 100, 116, 109, 122, 106, 67, 64];
const FAILED = [2, 3, 1, 5, 2, 1, 0, 3, 6, 2, 3, 2, 1, 1, 2, 8, 3, 2, 3, 1, 0, 2, 4, 3, 11, 3, 1, 2];

export const OVERVIEW_DATES = Array.from({length: 28}, (_, i) =>
  new Date(Date.UTC(2026, 10, 21 + i)).toISOString().slice(0, 10)
);
export const OVERVIEW_RUNS = RUNS;
export const OVERVIEW_FAILED = FAILED;

// Failure rate per day (fraction), shown as a percentage in the table.
export const OVERVIEW_RATES = RUNS.map((runs, i) => (runs ? FAILED[i] / runs : 0));

// Components §5: stacked bars, three series over 14 categories.
export const STACKED_CATEGORIES = Array.from({length: 14}, (_, i) => `Dec ${5 + i}`);
export const STACKED_SERIES = [
  {label: 'CX Agent', tone: 'series-1', values: Array.from({length: 14}, (_, i) => 30 + ((i * 7) % 25))},
  {label: 'Retriever', tone: 'series-2', values: Array.from({length: 14}, (_, i) => 20 + ((i * 5) % 18))},
  {label: 'Other', tone: 'series-3', values: Array.from({length: 14}, (_, i) => 6 + ((i * 3) % 9))}
];

// Components §5: heatmap of activity, 7 days by 12 two-hour slots.
export const HEATMAP_ROWS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const HEATMAP_COLUMNS = Array.from({length: 12}, (_, c) => String(c * 2).padStart(2, '0'));
export const HEATMAP_VALUES = HEATMAP_ROWS.map((_, r) =>
  HEATMAP_COLUMNS.map((_c, c) =>
    Math.max(0, Math.round((Math.sin((c - 2) / 3.2) + 1) * (r > 4 ? 22 : 48) + ((r * 7 + c * 3) % 9)))
  )
);

// Data table rows for the chart-card table view (same figures as the Overview table).
export const OVERVIEW_TABLE_COLUMNS = [
  {key: 'date', label: 'Date (UTC)', type: 'text'},
  {key: 'runs', label: 'Agent runs', type: 'number', align: 'end'},
  {key: 'failed', label: 'Failures', type: 'number', align: 'end'},
  {key: 'rate', label: 'Failure rate', type: 'number', format: 'percent', align: 'end'}
];
export const OVERVIEW_TABLE_ROWS = OVERVIEW_DATES.map((date, i) => ({
  id: date,
  date,
  runs: RUNS[i],
  failed: FAILED[i],
  rate: OVERVIEW_RATES[i]
})).reverse();

// Overview R3 script: the conversion rate per day (percent), second series for MultiSeries.
export const OVERVIEW_CONVERSIONS = [60, 66, 73, 67, 53, 33, 32, 64, 77, 79, 70, 76, 44, 40, 68, 81, 85, 78, 73, 46, 41, 77, 87, 82, 91, 80, 51, 48];
