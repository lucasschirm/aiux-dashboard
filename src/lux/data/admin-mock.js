// Seeded mock dataset for the Admin page: four entities (widgets, taxonomy,
// config, exposures), 40 records each. Pure: no AIUX, window or Date.now().
// Timestamps count back from MOCK_NOW. The vocabularies copy the Admin fixture
// (src/lux/components/fixtures is excluded from the build, so the data layer
// cannot import it).
//
// ENTITY_SCHEMA holds everything structural: columns, filter fields, editor
// fields, the record id and the required fields. Labels are translatable and
// live in the page's messages.js.
import {createRandom} from './mock/random.js';
import {minutesBefore} from './mock/now.js';
import {WIDGETS} from './widgets-mock.js';

export const ADMIN_ENTITIES = Object.freeze(['widgets', 'taxonomy', 'config', 'exposures']);

const WIDGET_TYPES = ['action', 'awareness'];
const CONTENT_TYPES = ['learning', 'case', 'incident', 'billing', 'campaign'];
const BOOST_VALUES = ['', '1', '2', '3'];

const TAX_VERBS = ['resume', 'check', 'update', 'upgrade', 'request', 'review', 'renew', 'track', 'book', 'cancel'];
const TAX_OBJECTS = ['course', 'case', 'credits', 'access'];
const TAX_JTBD = ['Learn and certify', 'Get support', 'Manage instance'];
const TAX_CATEGORIES = ['Training', 'Cases', 'Access', 'Upgrades'];
const TAX_SUBS = ['Course progress', 'Credits', 'Case status', 'Network', 'Planning'];

const CONFIG_GROUPS = ['weight', 'fatigue', 'boost', 'exposure', 'freshness', 'insights'];
const CONFIG_KEYS = ['importance', 'intent', 'timeSensitivity', 'tiers', 'window', 'enabled', 'limit'];
const CONFIG_TYPES = ['number', 'json', 'boolean'];

const EXPOSURE_TASK_PREFIX = ['LCA', 'CS', 'INV-'];

const pad = (value, width = 2) => String(value).padStart(width, '0');

// The Leaderboard's widgets, so an Admin widget key is a key the Leaderboard links to.
function widgetRows(random) {
  return WIDGETS.map((widget) => ({
    id: widget.key,
    key: widget.key,
    name: widget.name,
    type: widget.type,
    contentType: random.pick(CONTENT_TYPES),
    source: widget.source,
    boost: Number(widget.boostTier),
    active: widget.health !== 'hidden',
    description: `${widget.name}: shown to users in the matching region.`
  }));
}

function taxonomyRows(random) {
  return Array.from({length: 40}, (_, index) => {
    const name = `${TAX_VERBS[index % 10]}_${TAX_OBJECTS[Math.floor(index / 10)]}`;
    const tid = `TX-${pad(index + 1, 4)}`;
    return {
      id: tid,
      tid,
      name,
      jtbd: random.pick(TAX_JTBD),
      cat: random.pick(TAX_CATEGORIES),
      sub: random.pick(TAX_SUBS)
    };
  });
}

function configRows(random) {
  return Array.from({length: 40}, (_, index) => {
    const name = `${CONFIG_GROUPS[index % CONFIG_GROUPS.length]}.${CONFIG_KEYS[Math.floor(index / CONFIG_GROUPS.length)]}`;
    const type = random.pick(CONFIG_TYPES);
    const value =
      type === 'number'
        ? String(random.int(1, 9))
        : type === 'boolean'
          ? random.pick(['true', 'false'])
          : '[{"min":3,"max":4,"penalty":5}, …]';
    return {id: name, name, value, type, desc: `Rule ${name} used by the ranking pass.`};
  });
}

function exposureRows(random) {
  return Array.from({length: 40}, (_, index) => {
    const widget = random.pick(WIDGETS).name;
    const task = random.next() < 0.2 ? '—' : `${random.pick(EXPOSURE_TASK_PREFIX)}${random.int(1000000, 9999999)}`;
    const name = `OneCX User${pad(index + 1, 3)} — ${widget}`;
    const seen = minutesBefore(random.int(10, 60 * 24 * 20));
    const eng = random.next() < 0.5 ? null : minutesBefore(random.int(1, 9));
    return {id: name, name, widget, task, count: random.int(1, 9), seen, eng};
  });
}

const SEEDS = {widgets: 2601, taxonomy: 2602, config: 2603, exposures: 2604};
const GENERATORS = {widgets: widgetRows, taxonomy: taxonomyRows, config: configRows, exposures: exposureRows};

/** The seeded records of one entity, freshly built on every call. */
export function seedRows(entity) {
  const generate = GENERATORS[entity];
  if (!generate) throw new Error(`unknown admin entity: ${entity}`);
  return generate(createRandom(SEEDS[entity]));
}

/**
 * Structure of each entity. `idField` is the form field whose value is the
 * record id (widgets: key, taxonomy: tid, config and exposures: name); an edit
 * finds its record by that value. `required` lists the form fields the service
 * refuses to save empty. `numeric` form fields are stored as numbers or null.
 */
export const ENTITY_SCHEMA = Object.freeze({
  widgets: {
    icon: 'ai-sparkle',
    idField: 'key',
    nameKey: 'name',
    mobileKeys: ['key', 'type'],
    columns: [
      {key: 'name', type: 'text', sortable: true, truncate: 260, rowHeader: true},
      {key: 'key', type: 'mono', sortable: true},
      {key: 'type', type: 'text', sortable: true},
      {key: 'contentType', type: 'text', sortable: true},
      {key: 'source', type: 'text', sortable: true, truncate: 200},
      {key: 'boost', type: 'number', format: 'integer', sortable: true, align: 'end'},
      {key: 'active', type: 'badge', sortable: true}
    ],
    filterFields: [
      {key: 'name', type: 'text'},
      {key: 'key', type: 'text'},
      {key: 'type', type: 'text'},
      {key: 'contentType', type: 'text'},
      {key: 'source', type: 'text'},
      {key: 'boost', type: 'number'},
      {key: 'active', type: 'boolean'}
    ],
    form: [
      {name: 'key', type: 'text', required: true},
      {name: 'name', type: 'text', required: true},
      {name: 'description', type: 'textarea', required: true, span: 2},
      {name: 'type', type: 'select', required: true, options: WIDGET_TYPES},
      {name: 'contentType', type: 'select', required: true, options: CONTENT_TYPES},
      {name: 'source', type: 'text'},
      {name: 'boost', type: 'select', options: BOOST_VALUES, tiers: true},
      {name: 'active', type: 'toggle', span: 2}
    ],
    numeric: ['boost']
  },
  taxonomy: {
    icon: 'tree-flow',
    idField: 'tid',
    nameKey: 'name',
    mobileKeys: ['tid', 'jtbd'],
    columns: [
      {key: 'name', type: 'text', sortable: true, rowHeader: true},
      {key: 'tid', type: 'mono', sortable: true},
      {key: 'jtbd', type: 'text', sortable: true},
      {key: 'cat', type: 'text', sortable: true},
      {key: 'sub', type: 'text', sortable: true}
    ],
    filterFields: [
      {key: 'name', type: 'text'},
      {key: 'tid', type: 'text'},
      {key: 'jtbd', type: 'text'},
      {key: 'cat', type: 'text'},
      {key: 'sub', type: 'text'}
    ],
    form: [
      {name: 'name', type: 'text', required: true},
      {name: 'tid', type: 'text', required: true},
      {name: 'jtbd', type: 'select', required: true, options: TAX_JTBD},
      {name: 'cat', type: 'text'},
      {name: 'sub', type: 'text'}
    ],
    numeric: []
  },
  config: {
    icon: 'sliders',
    idField: 'name',
    nameKey: 'name',
    mobileKeys: ['value', 'type'],
    columns: [
      {key: 'name', type: 'text', sortable: true, rowHeader: true},
      {key: 'value', type: 'mono', sortable: true},
      {key: 'type', type: 'text', sortable: true},
      {key: 'desc', type: 'text', truncate: 360}
    ],
    filterFields: [
      {key: 'name', type: 'text'},
      {key: 'value', type: 'text'},
      {key: 'type', type: 'text'},
      {key: 'desc', type: 'text'}
    ],
    form: [
      {name: 'name', type: 'text', required: true},
      {name: 'value', type: 'text', required: true},
      {name: 'type', type: 'select', required: true, options: CONFIG_TYPES},
      {name: 'desc', type: 'textarea', span: 2}
    ],
    numeric: []
  },
  exposures: {
    icon: 'chart-speedometer',
    idField: 'name',
    nameKey: 'name',
    mobileKeys: ['widget', 'seen'],
    columns: [
      {key: 'name', type: 'text', sortable: true, truncate: 260, rowHeader: true},
      {key: 'widget', type: 'text', sortable: true, truncate: 260},
      {key: 'task', type: 'mono', sortable: true},
      {key: 'count', type: 'number', format: 'integer', sortable: true, align: 'end'},
      {key: 'seen', type: 'datetime', sortable: true},
      {key: 'eng', type: 'datetime', sortable: true}
    ],
    filterFields: [
      {key: 'name', type: 'text'},
      {key: 'widget', type: 'text'},
      {key: 'task', type: 'text'},
      {key: 'count', type: 'number'}
    ],
    form: [
      {name: 'name', type: 'text', required: true},
      {name: 'widget', type: 'text'},
      {name: 'task', type: 'text'},
      {name: 'count', type: 'text'}
    ],
    numeric: ['count']
  }
});
