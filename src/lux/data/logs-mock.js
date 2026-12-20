// Seeded mock dataset for the Logs page: today's application messages, newest
// first. Pure: no AIUX, window or Date.now(). Timestamps count back from
// MOCK_NOW. The vocabularies copy the Logs fixture (src/lux/components/fixtures
// is excluded from the build, so the data layer cannot import it).
import {createRandom} from './mock/random.js';
import {MOCK_NOW} from './mock/now.js';

export const LOG_LEVELS = Object.freeze(['Debug', 'Information', 'Warning', 'Error']);

/** Level counts of the whole dataset; they sum to the row count. */
export const LOG_LEVEL_COUNTS = Object.freeze({Debug: 340, Information: 1204, Warning: 86, Error: 12});

/** Age of the telemetry cache shown in the page's Telemetry heading, in minutes. */
export const TELEMETRY_CACHE_MINUTES = 10;

const SEED = 1642;
const NOW_MS = Date.parse(MOCK_NOW);
const WIDGETS = Object.freeze(['learning_credits', 'task_queue', 'next_best_action', 'skill_match']);

const pad = (value) => String(value).padStart(2, '0');

function userId(random) {
  return `${random.int(0x1000, 0xffff).toString(16)}…`;
}

// Each generator returns {module, method, message, ms}; `ms` is the duration
// in the message's [ms=N] tag, or null. `k` counts the rows of that level.
const GENERATORS = {
  Debug: (random, k) =>
    k % 2 === 0
      ? {
          module: 'TraceApi',
          method: 'conversationTrace',
          ms: null,
          message: `Trace shaped: ${random.int(5, 30)} messages, 1 run, ${random.int(3, 15)} steps, ${random.int(2, 12)} generations`
        }
      : {
          module: 'Scoring',
          method: 'computeFinal',
          ms: null,
          message: `core=${random.int(40, 90)}.0 fatigue=0 boost=${random.int(0, 12)} final=${random.int(40, 99)}.0 for candidate LCA${random.int(1000000, 9999999)}`
        },
  Information: (random, k) => {
    const pick = k % 4;
    if (pick === 0) {
      const ms = random.int(350, 450);
      return {
        module: 'FeedApi',
        method: 'getUserFeed',
        ms,
        message: `Ranked ${random.int(4, 8)} cards for user ${userId(random)} in ${ms} ms [ms=${ms}]`
      };
    }
    if (pick === 1) {
      const ms = random.int(20, 60);
      return {module: 'Logs', method: 'telemetry', ms, message: `Telemetry cache refreshed: 1,000 rows, mean ${ms} ms [ms=${ms}]`};
    }
    if (pick === 2) {
      const ms = random.int(8, 40);
      return {
        module: 'Exposure',
        method: 'record',
        ms,
        message: `Recorded ${random.int(1, 6)} exposures for widget ${random.pick(WIDGETS)} [ms=${ms}]`
      };
    }
    const ms = random.int(90, 180);
    return {
      module: 'InsightRefresh',
      method: 'publish',
      ms,
      message: `Published generation ${random.int(1800, 1900)} · data through ${pad(random.int(0, 6))}:${pad(random.int(0, 59))} UTC [ms=${ms}]`
    };
  },
  Warning: (random, k) => {
    const pick = k % 3;
    if (pick === 0) {
      return {
        module: 'Intents',
        method: 'fetchIntents',
        ms: null,
        message: 'Personalization service returned 401; continuing without intent matching'
      };
    }
    if (pick === 1) {
      return {
        module: 'InsightRefresh',
        method: 'readReport',
        ms: null,
        message: `Snapshot lag ${random.int(11, 40)} min exceeds 10 min threshold; marking stale`
      };
    }
    return {
      module: 'TmsClient',
      method: 'fetchTasksForUser',
      ms: null,
      message: `Retrying after HTTP 429 (attempt ${random.int(2, 3)} of 3)`
    };
  },
  Error: (random, k) => {
    if (k % 3 !== 2) {
      return {
        module: 'TmsClient',
        method: 'fetchTasksForUser',
        ms: 5000,
        message: `Task service timeout after 5000 ms for user ${userId(random)} [ms=5000]`
      };
    }
    return {
      module: 'Quality',
      method: 'evaluate',
      ms: null,
      message: 'Monitor "Tool error rate" failed: snapshot older than ten minutes'
    };
  }
};

function shuffle(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = random.int(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildRows() {
  const random = createRandom(SEED);
  const levels = [];
  for (const level of LOG_LEVELS) {
    for (let n = 0; n < LOG_LEVEL_COUNTS[level]; n += 1) levels.push(level);
  }
  const sequence = shuffle(levels, random);
  const seen = Object.fromEntries(LOG_LEVELS.map((level) => [level, 0]));
  let offsetSeconds = 0;
  return sequence.map((level, index) => {
    const k = seen[level];
    seen[level] += 1;
    const {module, method, message, ms} = GENERATORS[level](random, k);
    const created = new Date(NOW_MS - offsetSeconds * 1000).toISOString().slice(0, 19).replace('T', ' ');
    offsetSeconds += random.int(2, 9);
    return {
      id: `log-${String(index + 1).padStart(4, '0')}`,
      created,
      level,
      module,
      method,
      message,
      ms
    };
  });
}

/** All rows, newest first. */
export const LOG_ROWS = Object.freeze(buildRows());
