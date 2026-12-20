// Daily traffic behind the Overview page: a static, seeded mock. One dataset
// covers OVERVIEW_DAYS UTC days ending on the day of MOCK_NOW. Every day and
// cohort is generated from a fixed seed, so any window is deterministic.
// The "unknown" cohort has users but no attributable traffic in this mock, so
// a filter on it returns no data (the page's empty states).
import {createRandom} from './mock/random.js';
import {MOCK_NOW, minutesBefore} from './mock/now.js';

export const OVERVIEW_DAYS = 190;
export const SNAPSHOT_LAG_MINUTES = 14;
export const TOOL_NAME = 'GSDR AI search tool';
export const NEVER_SHOWN_WIDGETS = Object.freeze(['Welcome tour', 'Renew subscription']);
export const COHORT_IDS = Object.freeze(['all', 'internal', 'external', 'unknown']);
export const COHORT_MEMBERS = Object.freeze(['internal', 'external', 'unknown']);

const DAY_MS = 86_400_000;
const LAST_DAY_MS = Date.parse(MOCK_NOW.slice(0, 10));
const FIRST_DAY_MS = LAST_DAY_MS - (OVERVIEW_DAYS - 1) * DAY_MS;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

export const OVERVIEW_FIRST_DAY = isoDay(FIRST_DAY_MS);
export const OVERVIEW_LAST_DAY = isoDay(LAST_DAY_MS);

/** Dataset index of a UTC date (YYYY-MM-DD). Dates outside the dataset give negative or large indexes. */
export function dayIndexOf(date) {
  return Math.round((Date.parse(date) - FIRST_DAY_MS) / DAY_MS);
}

/** UTC date (YYYY-MM-DD) of a dataset index. */
export function dateOfDay(index) {
  return isoDay(FIRST_DAY_MS + index * DAY_MS);
}

const isWeekend = (index) => {
  const weekday = new Date(FIRST_DAY_MS + index * DAY_MS).getUTCDay();
  return weekday === 0 || weekday === 6;
};

export const COHORTS = Object.freeze({
  internal: Object.freeze({seed: 1, users: 24, activeRate: 0.9, share: 0.68, failure: 0.024, durationMs: 6400}),
  external: Object.freeze({seed: 2, users: 13, activeRate: 0.9, share: 0.32, failure: 0.042, durationMs: 7300}),
  unknown: Object.freeze({seed: 3, users: 2, activeRate: 0.5, share: 0, failure: 0.03, durationMs: 7000})
});

export const AGENTS = Object.freeze([
  {name: 'MyNow Hub CX Agent', weight: 0.62},
  {name: 'Resolution Retriever', weight: 0.2},
  {name: 'Case Summarizer', weight: 0.07},
  {name: 'Knowledge Finder', weight: 0.05},
  {name: 'Survey Agent', weight: 0.03},
  {name: 'Triage Agent', weight: 0.03}
]);

// Cost per run in USD and tokens per run. The guardrail model has no price.
export const MODELS = Object.freeze([
  {id: 'large', unitCost: 0.055, tokensPerRun: 1300, priced: true},
  {id: 'small', unitCost: 0.0108, tokensPerRun: 4000, priced: true},
  {id: 'embedding', unitCost: 0.0026, tokensPerRun: 5000, priced: true},
  {id: 'guardrail', unitCost: 0, tokensPerRun: 500, priced: false}
]);

function generateDay(index, cohort) {
  const config = COHORTS[cohort];
  const rnd = createRandom((index + 1) * 1_000_003 + config.seed * 97);
  const base = 66 * (isWeekend(index) ? 0.55 : 1) * (0.9 + (0.2 * index) / (OVERVIEW_DAYS - 1));
  const conversations = config.share === 0 ? 0 : Math.round(base * config.share * (0.85 + 0.3 * rnd.next()));
  const runs = Math.round(conversations * (1.25 + 0.15 * rnd.next()));
  const failed = Math.round(runs * config.failure * (0.6 + 0.8 * rnd.next()));
  const durationMs = Math.round(config.durationMs * (0.9 + 0.2 * rnd.next()));
  const p95Ms = Math.round(durationMs * (2.4 + 0.4 * rnd.next()));
  const toolExecutions = Math.round(runs * 0.22);
  const toolErrors = Math.round(toolExecutions * (0.055 + 0.03 * rnd.next()));
  const answered = Math.round(conversations * 0.9);
  const resolved = Math.round(answered * (0.3 + 0.08 * rnd.next()));
  const createCase = Math.round(answered * 0.04);
  const notResolved = Math.round(answered * (0.015 + 0.01 * rnd.next()));
  const noAction = Math.max(0, answered - resolved - createCase - notResolved);
  const agents = AGENTS.map((agent) => Math.round(conversations * agent.weight));
  const models = MODELS.map((model) => ({
    cost: model.priced ? runs * model.unitCost * (0.9 + 0.2 * rnd.next()) : 0,
    tokens: Math.round(runs * model.tokensPerRun)
  }));
  return {
    conversations, runs, failed, durationMs, p95Ms, toolExecutions, toolErrors,
    answered, resolved, createCase, notResolved, noAction, agents, models
  };
}

const cache = new Map();

/**
 * One day of one cohort. Null outside the dataset or for an unknown cohort.
 * @returns {null | {conversations: number, runs: number, failed: number, durationMs: number, p95Ms: number,
 *   toolExecutions: number, toolErrors: number, answered: number, resolved: number, createCase: number,
 *   notResolved: number, noAction: number, agents: number[], models: {cost: number, tokens: number}[]}}
 */
export function dayRecord(index, cohort) {
  if (!Number.isInteger(index) || index < 0 || index >= OVERVIEW_DAYS || !COHORTS[cohort]) return null;
  const key = `${index}|${cohort}`;
  if (!cache.has(key)) cache.set(key, generateDay(index, cohort));
  return cache.get(key);
}

/** Timestamp of the analytics snapshot, behind MOCK_NOW by SNAPSHOT_LAG_MINUTES. */
export const SNAPSHOT_AS_OF = minutesBefore(SNAPSHOT_LAG_MINUTES);
