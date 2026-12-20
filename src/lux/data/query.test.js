import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {matchesText, paginate, sortRows} from './query.js';

const rows = (count) => Array.from({length: count}, (_, i) => ({id: i + 1}));

describe('paginate', () => {
  it('clamps a page past the end to the last page', () => {
    const result = paginate(rows(10), 9, 4);
    assert.equal(result.page, 3);
    assert.equal(result.pageCount, 3);
    assert.equal(result.rows.length, 2);
    assert.equal(result.total, 10);
    assert.deepEqual(result.rows.map((r) => r.id), [9, 10]);
  });
  it('returns page 1 of 1 for no rows', () => {
    assert.deepEqual(paginate([], 2, 4), {rows: [], page: 1, pageCount: 1, total: 0});
  });
  it('clamps page 0, negative and non-numeric values to 1', () => {
    assert.equal(paginate(rows(10), 0, 4).page, 1);
    assert.equal(paginate(rows(10), -3, 4).page, 1);
    assert.equal(paginate(rows(10), Number.NaN, 4).page, 1);
  });
  it('returns the rows of the requested page', () => {
    assert.deepEqual(paginate(rows(10), 2, 4).rows.map((r) => r.id), [5, 6, 7, 8]);
  });
});

describe('sortRows', () => {
  const data = [
    {n: 'b', v: 2},
    {n: 'a', v: null},
    {n: 'c', v: 1},
    {n: 'd', v: 2}
  ];
  it('sorts ascending and keeps equal rows in their original order', () => {
    assert.deepEqual(sortRows(data, 'v', 'asc').map((r) => r.n), ['c', 'b', 'd', 'a']);
  });
  it('sorts descending, keeps ties in order, and still puts null last', () => {
    assert.deepEqual(sortRows(data, 'v', 'desc').map((r) => r.n), ['b', 'd', 'c', 'a']);
  });
  it('sorts strings case-insensitively with a fixed collator', () => {
    const names = [{n: 'Zed'}, {n: 'apple'}, {n: 'Banana'}];
    assert.deepEqual(sortRows(names, 'n', 'asc').map((r) => r.n), ['apple', 'Banana', 'Zed']);
  });
  it('sorts numeric runs by value', () => {
    const names = [{n: 'item10'}, {n: 'item2'}, {n: 'item1'}];
    assert.deepEqual(sortRows(names, 'n', 'asc').map((r) => r.n), ['item1', 'item2', 'item10']);
  });
  it('puts NaN last, like null', () => {
    const values = [{v: Number.NaN}, {v: 3}, {v: 1}];
    const asc = sortRows(values, 'v', 'asc');
    assert.deepEqual(asc.slice(0, 2).map((r) => r.v), [1, 3]);
    assert.ok(Number.isNaN(asc.at(-1).v));
    const desc = sortRows(values, 'v', 'desc');
    assert.deepEqual(desc.slice(0, 2).map((r) => r.v), [3, 1]);
    assert.ok(Number.isNaN(desc.at(-1).v));
  });
  it('does not mutate its input', () => {
    const copy = data.map((r) => ({...r}));
    sortRows(data, 'v', 'asc');
    assert.deepEqual(data, copy);
  });
});

describe('matchesText', () => {
  const row = {message: 'Request Timeout', module: 'auth'};
  it('matches case-insensitively on any listed key', () => {
    assert.equal(matchesText(row, ['message', 'module'], 'timeout'), true);
    assert.equal(matchesText(row, ['message', 'module'], 'AUTH'), true);
  });
  it('ignores keys that are not listed', () => {
    assert.equal(matchesText(row, ['module'], 'timeout'), false);
  });
  it('trims the query', () => {
    assert.equal(matchesText(row, ['message'], '  request  '), true);
  });
  it('matches everything for an empty or blank query', () => {
    assert.equal(matchesText(row, ['message'], ''), true);
    assert.equal(matchesText(row, ['message'], '   '), true);
  });
  it('handles missing values without throwing', () => {
    assert.equal(matchesText({}, ['message'], 'x'), false);
  });
});
