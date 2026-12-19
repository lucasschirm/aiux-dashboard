// Locale-aware value formatting shared by every component.
// Components receive raw numbers or ISO strings and format them here, so a
// page only passes data. Missing values render as an em dash.
import {isServer} from 'lit';

const DASH = '—';
const cache = new Map();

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

function formatDuration(ms, locale) {
  const n = (options) => formatter('number', locale, options);
  if (Math.abs(ms) < 1000) return `${n({maximumFractionDigits: 0}).format(ms)} ms`;
  if (Math.abs(ms) < 60_000) return `${n({maximumFractionDigits: 1}).format(ms / 1000)} s`;
  const totalSeconds = Math.round(ms / 1000);
  if (Math.abs(totalSeconds) < 3600) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}m ${seconds}s`;
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  return `${hours}h ${minutes}m`;
}

const DATE_OPTIONS = {
  date: {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'},
  datetime: {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC'},
  time: {hour: 'numeric', minute: '2-digit', timeZone: 'UTC'}
};

/**
 * Formats a value for display.
 * @param {unknown} value raw number, ISO date string, or preformatted string
 * @param {'number'|'integer'|'percent'|'points'|'currency'|'compact'|'duration'|'date'|'datetime'|'time'} [format]
 * @param {{locale?: string, currency?: string, digits?: number}} [options]
 * @returns {string}
 */
export function formatValue(value, format = 'number', {locale, currency = 'USD', digits} = {}) {
  if (value === null || value === undefined || value === '') return DASH;
  const loc = locale ?? resolveLocale();

  if (format in DATE_OPTIONS) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return DASH;
    return tidy(formatter('date', loc, DATE_OPTIONS[format]).format(date));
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
