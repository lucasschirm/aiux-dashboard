import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {decodeConditions, encodeConditions, normalizeQuery} from './admin-query.js';

const FIELDS = ['name', 'source', 'boost', 'active'];
const OPERATORS = ['contains', 'equals', 'is_empty', 'is_not_empty', 'greater_than'];
const decode = (param) => decodeConditions(param, FIELDS, OPERATORS);

describe('encodeConditions', () => {
  it('writes field:operator:value parts joined by a semicolon', () => {
    assert.equal(
      encodeConditions([
        {field: 'active', operator: 'equals', value: 'true'},
        {field: 'source', operator: 'contains', value: 'Learn'}
      ]),
      'active:equals:true;source:contains:Learn'
    );
  });

  it('encodes ":", ";" and "%" inside a value so the separators stay unambiguous', () => {
    const text = encodeConditions([{field: 'name', operator: 'contains', value: 'a:b;c%d'}]);
    assert.equal(text, 'name:contains:a%3Ab%3Bc%25d');
  });

  it('gives an empty string for no conditions or a non-array', () => {
    assert.equal(encodeConditions([]), '');
    assert.equal(encodeConditions(undefined), '');
    assert.equal(encodeConditions('name'), '');
  });

  it('skips a condition without a field or an operator', () => {
    assert.equal(
      encodeConditions([{operator: 'equals', value: 'x'}, {field: 'name', value: 'x'}, null]),
      ''
    );
  });
});

describe('decodeConditions', () => {
  it('round-trips valid conditions, including values with separators and non-ASCII text', () => {
    const conditions = [
      {field: 'name', operator: 'contains', value: 'a:b;c%d é'},
      {field: 'active', operator: 'equals', value: 'true'},
      {field: 'source', operator: 'is_empty', value: ''}
    ];
    assert.deepEqual(decode(encodeConditions(conditions)), conditions);
  });

  it('returns no conditions for an absent or empty parameter', () => {
    assert.deepEqual(decode(undefined), []);
    assert.deepEqual(decode(''), []);
  });

  it('drops a condition on a field that is not allowlisted', () => {
    assert.deepEqual(decode('evil:equals:x'), []);
    assert.deepEqual(decode('evil:equals:x;name:contains:Learn'), [
      {field: 'name', operator: 'contains', value: 'Learn'}
    ]);
  });

  it('drops a condition whose operator is not allowlisted', () => {
    assert.deepEqual(decode('name:drop:x'), []);
  });

  it('drops a malformed part and keeps its valid neighbours', () => {
    assert.deepEqual(decode('a:b;name:contains:Learn;a:b:c:d;;;'), [
      {field: 'name', operator: 'contains', value: 'Learn'}
    ]);
  });

  it('never throws on hostile input and returns only valid conditions', () => {
    for (const hostile of ['a:b', ';;;', '%E0%A4%A', 'name:contains:%E0%A4%A', ':::', '%', '\u0000:\u0000:\u0000']) {
      assert.doesNotThrow(() => decode(hostile), hostile);
    }
    assert.deepEqual(decode('a:b'), []);
    assert.deepEqual(decode(';;;'), []);
    assert.deepEqual(decode('%E0%A4%A'), []);
    assert.deepEqual(decode('name:contains:%E0%A4%A'), []);
  });

  it('drops a value-taking operator with a blank value, and empties the value of a valueless operator', () => {
    assert.deepEqual(decode('name:contains:'), []);
    assert.deepEqual(decode('name:contains:%20%20'), []);
    assert.deepEqual(decode('source:is_empty:ignored'), [{field: 'source', operator: 'is_empty', value: ''}]);
  });

  it('gives no conditions for a non-string parameter', () => {
    assert.deepEqual(decodeConditions(['name:contains:x'], FIELDS, OPERATORS), []);
    assert.deepEqual(decodeConditions(42, FIELDS, OPERATORS), []);
  });
});

describe('normalizeQuery', () => {
  it('keeps the structurally valid parts as written and drops the rest', () => {
    assert.equal(normalizeQuery('a:b;name:contains:Learn;a:b:c:d;;;%E0%A4%A:x:y'), 'name:contains:Learn');
  });

  it('gives an empty string for a non-string or a value with no valid part', () => {
    assert.equal(normalizeQuery(undefined), '');
    assert.equal(normalizeQuery(['x:y:z']), '');
    assert.equal(normalizeQuery('a:b'), '');
  });

  it('is stable: normalising twice gives the same value', () => {
    const once = normalizeQuery('a;name:equals:x;b:c');
    assert.equal(normalizeQuery(once), once);
  });
});
