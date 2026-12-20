// Locale-aware value formatting shared by every component.
// Components receive raw numbers or ISO strings and format them here, so a
// page only passes data. Missing values render as an em dash.
import {isServer} from 'lit';

const DASH = '—';
const cache = new Map();
// A date-only ISO string ("2026-12-19") has no zone: it is shown as its UTC calendar day.
export const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The page language (the ServiceNow user's language) as a BCP 47 tag, or
 * undefined to use the runtime default. Same normalisation as status-card.
 */
export function resolveLocale() {
  if (isServer) return undefined;
  const raw = (document.documentElement.lang || navigator.language || '').replace(/_/g, '-');
  try {
    const [canonical] = Intl.getCanonicalLocales(raw);
    return canonical || undefined;
  } catch {
    return undefined;
  }
}

function formatter(kind, locale, options) {
  const key = `${kind}|${locale ?? ''}|${JSON.stringify(options)}`;
  let instance = cache.get(key);
  if (!instance) {
    instance =
      kind === 'date'
        ? new Intl.DateTimeFormat(locale, options)
        : new Intl.NumberFormat(locale, options);
    cache.set(key, instance);
  }
  return instance;
}

// ICU uses narrow no-break spaces before AM/PM; plain spaces keep text
// matching and copy/paste predictable.
const tidy = (text) => text.replace(/[\u202f\u00a0]/g, ' ');

// The narrow unit label for a unit ("ms", "s", "m", "h" in en-US, "Sek." in de-DE), from Intl.
function unitLabel(unit, locale) {
  const parts = formatter('number', locale, {style: 'unit', unit, unitDisplay: 'narrow'}).formatToParts(1);
  return parts.find((part) => part.type === 'unit')?.value ?? unit;
}

// Durations are formatted from the absolute value. The sign is applied once, by
// Intl (signDisplay "negative", so a value that rounds to zero shows no sign), and
// the locale supplies the minus sign. Intl.DurationFormat is not used: it writes
// seconds without padding ("1m 4s"), and en-US output keeps "1m 04s".
function formatDuration(ms, locale) {
  const signed = (value, options) => formatter('number', locale, {signDisplay: 'negative', ...options}).format(value);
  const unitText = (value, unit, options = {}) =>
    formatter('number', locale, {style: 'unit', unit, unitDisplay: 'narrow', ...options}).format(value);
  const sign = ms < 0 ? -1 : 1;
  const abs = Math.abs(ms);
  if (abs < 1000) return `${signed(sign * abs, {maximumFractionDigits: 0})} ${unitLabel('millisecond', locale)}`;
  if (abs < 60_000) return `${signed(sign * abs / 1000, {maximumFractionDigits: 1})} ${unitLabel('second', locale)}`;
  const totalSeconds = Math.round(abs / 1000);
  if (totalSeconds < 3600) {
    const minutes = Math.floor(totalSeconds / 60);
    return `${unitText(sign * minutes, 'minute', {signDisplay: 'negative'})} ${unitText(totalSeconds % 60, 'second', {minimumIntegerDigits: 2})}`;
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${unitText(sign * hours, 'hour', {signDisplay: 'negative'})} ${unitText(minutes, 'minute', {minimumIntegerDigits: 2})}`;
}

const DATE_OPTIONS = {
  date: {month: 'short', day: 'numeric', year: 'numeric'},
  datetime: {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'},
  time: {hour: 'numeric', minute: '2-digit'},
  // For a value from another year: the year is shown, so last December does not read as this one.
  'datetime-year': {month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'},
  // Month and day only, for a due date where the year is implied.
  'date-short': {month: 'short', day: 'numeric'}
};

/**
 * Formats a value for display.
 * Dates and times use the user's time zone unless `timeZone` is given. A date-only
 * ISO string ("2026-12-18") has no zone, so it is shown as its calendar day in UTC.
 * @param {unknown} value raw number, ISO date string, or preformatted string
 * @param {'number'|'integer'|'percent'|'points'|'currency'|'compact'|'duration'|'date'|'datetime'|'datetime-year'|'date-short'|'time'} [format]
 * @param {{locale?: string, currency?: string, digits?: number, timeZone?: string}} [options]
 * @returns {string}
 */
export function formatValue(value, format = 'number', {locale, currency = 'USD', digits, timeZone} = {}) {
  if (value === null || value === undefined || value === '') return DASH;
  const loc = locale ?? resolveLocale();

  if (format in DATE_OPTIONS) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return DASH;
    const zone = timeZone ?? (typeof value === 'string' && ISO_DATE_ONLY.test(value) ? 'UTC' : undefined);
    return tidy(formatter('date', loc, {...DATE_OPTIONS[format], ...(zone ? {timeZone: zone} : {})}).format(date));
  }

  if (typeof value === 'string') return value;
  if (typeof value !== 'number' || !Number.isFinite(value)) return DASH;

  switch (format) {
    case 'integer':
      return formatter('number', loc, {maximumFractionDigits: 0}).format(value);
    case 'percent':
      // An explicit digits fixes the decimals ("89.0%"); the default shows up to one.
      return formatter('number', loc, digits === undefined ? {style: 'percent', maximumFractionDigits: 1} : {style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits}).format(value);
    case 'points':
      return `${formatter('number', loc, {maximumFractionDigits: digits ?? 1}).format(value)} pt`;
    case 'currency':
      return formatter('number', loc, {style: 'currency', currency}).format(value);
    case 'compact':
      return formatter('number', loc, {notation: 'compact', maximumFractionDigits: digits ?? 1}).format(value);
    case 'duration':
      return formatDuration(value, loc);
    default:
      return formatter('number', loc, {maximumFractionDigits: digits ?? 2}).format(value);
  }
}
