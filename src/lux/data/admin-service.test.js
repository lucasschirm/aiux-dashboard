import {afterEach, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {ALLOWED_FIELDS, ALLOWED_OPERATORS, PAGE_SIZE, deleteRecord, queryEntity, saveRecord} from './admin-service.js';
import {ADMIN_ENTITIES} from './admin-mock.js';
import {resetMockStore} from './mock/store.js';

afterEach(() => resetMockStore());

const widgetForm = (overrides = {}) => ({
  key: 'quiz_nudge',
  name: 'Quiz nudge',
  description: 'Reminds learners to take the quiz.',
  type: 'action',
  contentType: 'learning',
  source: 'Now Learning',
  boost: '2',
  active: true,
  ...overrides
});

describe('admin dataset', () => {
  it('seeds the Leaderboard widgets and 40 records for each other entity, with unique ids', async () => {
    const expected = {widgets: 64, taxonomy: 40, config: 40, exposures: 40};
    for (const entity of ADMIN_ENTITIES) {
      const all = await queryEntity({entity, page: 1});
      assert.equal(all.pagination.total, expected[entity], entity);
      const ids = new Set();
      for (let page = 1; page <= all.pagination.pageCount; page += 1) {
        for (const row of (await queryEntity({entity, page})).rows) ids.add(row.id);
      }
      assert.equal(ids.size, expected[entity], entity);
    }
  });

  it('finds exactly one widget for a Leaderboard widget key', async () => {
    const {WIDGETS} = await import('./widgets-mock.js');
    const key = WIDGETS[5].key;
    const result = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'key', operator: 'equals', value: key}],
      page: 1
    });
    assert.equal(result.pagination.total, 1);
    assert.equal(result.rows[0].id, key);
    assert.equal(result.rows[0].name, WIDGETS[5].name);
  });

  it('allowlists the filter fields of each entity and two operator sets', () => {
    assert.deepEqual(ALLOWED_FIELDS.widgets, ['name', 'key', 'type', 'contentType', 'source', 'boost', 'active']);
    assert.ok(ALLOWED_OPERATORS.includes('contains') && ALLOWED_OPERATORS.includes('greater_than'));
  });
});

describe('queryEntity', () => {
  it('returns one page of 25 with the total and the page count', async () => {
    const result = await queryEntity({entity: 'widgets', page: 1});
    assert.equal(result.rows.length, PAGE_SIZE);
    assert.deepEqual(result.pagination, {page: 1, pageCount: 3, pageSize: PAGE_SIZE, total: 64});
    assert.equal(result.columns.length, 7);
  });

  it('clamps a page past the end to the last page', async () => {
    const result = await queryEntity({entity: 'widgets', page: 999});
    assert.equal(result.pagination.page, 3);
    assert.equal(result.rows.length, 14);
  });

  it('applies the conditions: a boolean, a text contains and a number comparison', async () => {
    const all = await queryEntity({entity: 'widgets', page: 1});
    const active = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'active', operator: 'equals', value: 'true'}],
      page: 1
    });
    assert.ok(active.pagination.total > 0 && active.pagination.total < 64);
    assert.ok(active.rows.every((row) => row.active === true));

    const text = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'name', operator: 'contains', value: 'RESUME'}],
      page: 1
    });
    assert.ok(text.rows.every((row) => row.name.toLowerCase().includes('resume')));

    const boosted = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'boost', operator: 'greater_than', value: '1'}],
      page: 1
    });
    assert.ok(boosted.rows.every((row) => row.boost > 1));
    assert.ok(all.pagination.total >= boosted.pagination.total);
  });

  it('ignores a condition on a field that is not allowlisted', async () => {
    const plain = await queryEntity({entity: 'widgets', page: 1});
    const hostile = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'evil', operator: 'equals', value: 'x'}],
      page: 1
    });
    assert.equal(hostile.pagination.total, plain.pagination.total);
  });

  it('matches nothing for a text condition with no hit, and for a non-numeric number value', async () => {
    const none = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'source', operator: 'contains', value: 'zzz-no-match'}],
      page: 1
    });
    assert.equal(none.pagination.total, 0);
    assert.equal(none.pagination.pageCount, 1);
    assert.deepEqual(none.rows, []);

    const badNumber = await queryEntity({
      entity: 'widgets',
      conditions: [{field: 'boost', operator: 'greater_than', value: 'high'}],
      page: 1
    });
    assert.equal(badNumber.pagination.total, 0);
  });

  it('returns copies, so changing a row does not change the stored record', async () => {
    const first = await queryEntity({entity: 'taxonomy', page: 1});
    first.rows[0].name = 'changed';
    const again = await queryEntity({entity: 'taxonomy', page: 1});
    assert.notEqual(again.rows[0].name, 'changed');
  });
});

describe('saveRecord', () => {
  it('creates a widget, which then shows first in the list', async () => {
    const saved = await saveRecord({entity: 'widgets', mode: 'new', values: widgetForm()});
    assert.deepEqual(saved, {ok: true, id: 'quiz_nudge'});
    const first = await queryEntity({entity: 'widgets', page: 1});
    assert.equal(first.rows[0].id, 'quiz_nudge');
    assert.equal(first.rows[0].boost, 2);
    assert.equal(first.pagination.total, 65);
  });

  it('stores an empty boost tier as null and trims text', async () => {
    await saveRecord({entity: 'widgets', mode: 'new', values: widgetForm({boost: '', name: '  Quiz  '})});
    const row = (await queryEntity({entity: 'widgets', page: 1})).rows[0];
    assert.equal(row.boost, null);
    assert.equal(row.name, 'Quiz');
  });

  it('refuses a blank required field with its code and field', async () => {
    const result = await saveRecord({entity: 'widgets', mode: 'new', values: widgetForm({description: '   '})});
    assert.deepEqual(result, {ok: false, code: 'required', field: 'description'});
    assert.equal((await queryEntity({entity: 'widgets', page: 1})).pagination.total, 64);
  });

  it('refuses a duplicate id and a duplicate name, case-insensitively', async () => {
    const existing = (await queryEntity({entity: 'widgets', page: 1})).rows[0];
    assert.deepEqual(await saveRecord({entity: 'widgets', mode: 'new', values: widgetForm({key: existing.id})}), {
      ok: false,
      code: 'duplicate',
      field: 'key'
    });
    assert.deepEqual(
      await saveRecord({entity: 'widgets', mode: 'new', values: widgetForm({name: existing.name.toUpperCase()})}),
      {ok: false, code: 'duplicate', field: 'name'}
    );
  });

  it('refuses a new taxonomy entry whose intent name is taken', async () => {
    const result = await saveRecord({
      entity: 'taxonomy',
      mode: 'new',
      values: {name: 'resume_course', tid: 'TX-9999', jtbd: 'Get support', cat: '', sub: ''}
    });
    assert.deepEqual(result, {ok: false, code: 'duplicate', field: 'name'});
  });

  it('edits the record whose id matches and keeps its other fields', async () => {
    const before = (await queryEntity({entity: 'widgets', page: 1})).rows[0];
    const result = await saveRecord({
      entity: 'widgets',
      mode: 'edit',
      values: widgetForm({key: before.id, name: 'Renamed', description: 'Edited.', boost: '1'})
    });
    assert.deepEqual(result, {ok: true, id: before.id});
    const after = (await queryEntity({entity: 'widgets', page: 1})).rows.find((row) => row.id === before.id);
    assert.equal(after.name, 'Renamed');
    assert.equal(after.boost, 1);
    assert.equal(after.type, before.type);
  });

  it('renames the identity field of an edit when the record id is sent', async () => {
    const before = (await queryEntity({entity: 'widgets', page: 1})).rows[0];
    const result = await saveRecord({
      entity: 'widgets',
      mode: 'edit',
      recordId: before.id,
      values: widgetForm({key: 'renamed_key', name: before.name})
    });
    assert.deepEqual(result, {ok: true, id: 'renamed_key'});
    const rows = (await queryEntity({entity: 'widgets', page: 1})).rows;
    assert.equal(rows.some((row) => row.id === before.id), false);
    assert.equal(rows.find((row) => row.id === 'renamed_key').name, before.name);
  });

  it('refuses a rename onto the id of another record', async () => {
    const [first, second] = (await queryEntity({entity: 'widgets', page: 1})).rows;
    const result = await saveRecord({
      entity: 'widgets',
      mode: 'edit',
      recordId: first.id,
      values: widgetForm({key: second.id, name: 'Other title'})
    });
    assert.deepEqual(result, {ok: false, code: 'duplicate', field: 'key'});
  });

  it('answers notFound for an edit whose id matches no record', async () => {
    const result = await saveRecord({entity: 'widgets', mode: 'edit', values: widgetForm({key: 'missing'})});
    assert.deepEqual(result, {ok: false, code: 'notFound', field: 'key'});
  });

  it('refuses an edit that renames a record onto another record name', async () => {
    const [first, second] = (await queryEntity({entity: 'taxonomy', page: 1})).rows;
    const result = await saveRecord({
      entity: 'taxonomy',
      mode: 'edit',
      values: {name: second.name, tid: first.tid, jtbd: first.jtbd, cat: '', sub: ''}
    });
    assert.deepEqual(result, {ok: false, code: 'duplicate', field: 'name'});
  });

  it('refuses text in a numeric field with the invalid code, and saves nothing', async () => {
    const before = (await queryEntity({entity: 'widgets', page: 1})).pagination.total;
    assert.deepEqual(await saveRecord({entity: 'widgets', mode: 'new', values: widgetForm({key: 'nan_check', boost: 'high'})}), {
      ok: false,
      code: 'invalid',
      field: 'boost'
    });
    assert.equal((await queryEntity({entity: 'widgets', page: 1})).pagination.total, before);
  });

  it('reports the entity of a query result, so a page can tell which tab it answers', async () => {
    assert.equal((await queryEntity({entity: 'config', page: 1})).entity, 'config');
  });

  it('converts a numeric exposure count and leaves the count null when it is blank', async () => {
    const created = await saveRecord({
      entity: 'exposures',
      mode: 'new',
      values: {name: 'OneCX User999 — Quiz', widget: 'Quiz nudge', task: '', count: '4'}
    });
    assert.equal(created.ok, true);
    const row = (await queryEntity({entity: 'exposures', page: 1})).rows[0];
    assert.equal(row.count, 4);
    assert.equal(row.task, '');
  });
});

describe('deleteRecord', () => {
  it('removes the record, and a second delete of it is notFound', async () => {
    const id = (await queryEntity({entity: 'config', page: 1})).rows[0].id;
    assert.deepEqual(await deleteRecord({entity: 'config', id}), {ok: true});
    assert.equal((await queryEntity({entity: 'config', page: 1})).pagination.total, 39);
    assert.deepEqual(await deleteRecord({entity: 'config', id}), {ok: false, code: 'notFound'});
  });

  it('lands on the previous page when the only record of the last page is deleted', async () => {
    // 40 records: page 2 holds 15. Deleting 14 of them leaves one record on page 2; deleting that one leaves 25.
    const pageTwo = (await queryEntity({entity: 'exposures', page: 2})).rows;
    assert.equal(pageTwo.length, 15);
    for (const row of pageTwo.slice(0, 14)) await deleteRecord({entity: 'exposures', id: row.id});
    const [last] = (await queryEntity({entity: 'exposures', page: 2})).rows;
    assert.equal((await queryEntity({entity: 'exposures', page: 2})).rows.length, 1);
    assert.deepEqual(await deleteRecord({entity: 'exposures', id: last.id}), {ok: true});
    const after = await queryEntity({entity: 'exposures', page: 2});
    assert.equal(after.pagination.total, 25);
    assert.equal(after.pagination.page, 1);
    assert.equal(after.rows.length, 25);
  });
});
