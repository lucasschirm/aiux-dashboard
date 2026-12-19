import {beforeEach, describe, it} from 'node:test';
import assert from 'node:assert/strict';

import server from './server-script.js';

// Fake ServiceNow GlideAggregate. Records every call so tests can assert on
// what the server script asked the database for.
let fake;

function installGlideAggregate({count = 0, hasNext = true, canRead = true} = {}) {
  fake = {constructed: [], encoded: [], aggregates: [], queried: 0};
  globalThis.GlideAggregate = class {
    constructor(table) {
      fake.constructed.push(table);
      this._table = table;
    }
    canRead() {
      return canRead;
    }
    addEncodedQuery(query) {
      fake.encoded.push(query);
    }
    addAggregate(name) {
      fake.aggregates.push(name);
    }
    query() {
      fake.queried += 1;
    }
    next() {
      return hasNext;
    }
    getAggregate(name) {
      assert.equal(name, 'COUNT');
      return String(count);
    }
  };
}

function run(options = {}) {
  const data = {};
  server(data, options, {});
  return data;
}

describe('status-card server script', () => {
  beforeEach(() => {
    installGlideAggregate();
  });

  it('levels: 0 and 9 are ok', () => {
    for (const count of [0, 9]) {
      installGlideAggregate({count});
      assert.equal(run().level, 'ok', `count ${count}`);
    }
  });

  it('levels: 10 and 49 are warning', () => {
    for (const count of [10, 49]) {
      installGlideAggregate({count});
      assert.equal(run().level, 'warning', `count ${count}`);
    }
  });

  it('levels: 50 is critical', () => {
    installGlideAggregate({count: 50});
    assert.equal(run().level, 'critical');
  });

  it('reports count 0 when the aggregate has no row', () => {
    installGlideAggregate({count: 7, hasNext: false});
    const data = run();
    assert.equal(data.count, 0);
    assert.equal(data.level, 'ok');
  });

  it('defaults to the incident table and the active filter', () => {
    installGlideAggregate({count: 4});
    const data = run({});
    assert.deepEqual(fake.constructed, ['incident']);
    assert.deepEqual(fake.encoded, ['active=true']);
    assert.deepEqual(fake.aggregates, ['COUNT']);
    assert.equal(fake.queried, 1);
    assert.equal(data.count, 4);
  });

  it('maps the high_priority filter to a fixed encoded query', () => {
    installGlideAggregate({count: 2});
    run({filter: 'high_priority'});
    assert.deepEqual(fake.encoded, ['active=true^priority=1']);
  });

  it('rejects an unknown filter without constructing GlideAggregate', () => {
    installGlideAggregate({count: 2});
    const data = run({filter: 'priority=1'});
    assert.equal(data.error, 'unsupported_filter');
    assert.equal(data.count, undefined);
    assert.deepEqual(fake.constructed, []);
    assert.deepEqual(fake.encoded, []);
  });

  it('rejects a table outside the allowlist without constructing GlideAggregate', () => {
    installGlideAggregate({count: 2});
    const data = run({table: 'sys_user'});
    assert.equal(data.error, 'unsupported_table');
    assert.equal(data.count, undefined);
    assert.deepEqual(fake.constructed, []);
  });

  it('returns forbidden when the user cannot read the table', () => {
    installGlideAggregate({count: 9, canRead: false});
    const data = run({table: 'problem'});
    assert.equal(data.error, 'forbidden');
    assert.equal(data.count, undefined);
    assert.equal(fake.queried, 0);
  });
});
