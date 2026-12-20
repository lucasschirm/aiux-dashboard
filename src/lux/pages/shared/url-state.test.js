import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {readUrlState, toUrlQuery} from './url-state.js';

const pageSchema = {page: {type: 'int', default: 1, min: 1}};
const levelSchema = {
  level: {
    type: 'enum',
    values: ['Debug', 'Information', 'Warning', 'Error'],
    default: null
  }
};
const listSchema = {tags: {type: 'list', values: ['a', 'b'], default: []}};
const fullSchema = {
  ...pageSchema,
  ...levelSchema,
  ...listSchema,
  q: {type: 'string', default: ''},
  on: {type: 'bool', default: false}
};

describe('readUrlState', () => {
  it('turns a non-numeric int into the default', () => {
    assert.deepEqual(readUrlState({page: 'abc'}, pageSchema), {page: 1});
  });
  it('clamps an int below its minimum', () => {
    assert.deepEqual(readUrlState({page: '0'}, pageSchema), {page: 1});
    assert.deepEqual(readUrlState({page: '-4'}, pageSchema), {page: 1});
  });
  it('clamps an int above its maximum', () => {
    const schema = {size: {type: 'int', default: 25, min: 1, max: 100}};
    assert.deepEqual(readUrlState({size: '500'}, schema), {size: 100});
  });
  it('treats an integer too large to represent exactly as out of range', () => {
    const capped = {size: {type: 'int', default: 25, min: 1, max: 100}};
    assert.deepEqual(readUrlState({size: '99999999999999999999'}, capped), {size: 100});
    assert.deepEqual(readUrlState({page: '99999999999999999999'}, pageSchema), {page: 1});
  });
  it('keeps a large int that has no maximum, and rejects fractions', () => {
    assert.deepEqual(readUrlState({page: '999'}, pageSchema), {page: 999});
    assert.deepEqual(readUrlState({page: '2.5'}, pageSchema), {page: 1});
  });
  it('turns an unknown enum value into the default', () => {
    assert.deepEqual(readUrlState({level: 'Fatal'}, levelSchema), {level: null});
  });
  it('keeps a known enum value', () => {
    assert.deepEqual(readUrlState({level: 'Error'}, levelSchema), {level: 'Error'});
  });
  it('drops list entries that are not in the allowed values', () => {
    assert.deepEqual(readUrlState({tags: 'a,zz,b'}, listSchema), {tags: ['a', 'b']});
  });
  it('removes duplicate and empty list entries', () => {
    assert.deepEqual(readUrlState({tags: 'b,,b, a '}, listSchema), {tags: ['b', 'a']});
  });
  it('falls back to the default when a list has no valid entry', () => {
    assert.deepEqual(readUrlState({tags: 'zz'}, listSchema), {tags: []});
  });
  it('parses booleans and rejects other spellings', () => {
    assert.deepEqual(readUrlState({on: 'true'}, fullSchema).on, true);
    assert.deepEqual(readUrlState({on: '0'}, fullSchema).on, false);
    assert.deepEqual(readUrlState({on: 'yes'}, fullSchema).on, false);
  });
  it('returns every schema key, with defaults for missing keys', () => {
    assert.deepEqual(readUrlState(undefined, fullSchema), {
      page: 1,
      level: null,
      tags: [],
      q: '',
      on: false
    });
  });
  it('uses the first value when a key repeats', () => {
    assert.deepEqual(readUrlState({page: ['3', '4']}, pageSchema), {page: 3});
  });
});

describe('readUrlState with normalize', () => {
  const sortField = {
    type: 'string',
    default: 'created:desc',
    normalize: (value) => (/^(created|level):(asc|desc)$/.test(value) ? value : null)
  };
  it('keeps a value the field accepts', () => {
    assert.deepEqual(readUrlState({sort: 'level:asc'}, {sort: sortField}), {sort: 'level:asc'});
  });
  it('turns a value the field rejects into the default', () => {
    assert.deepEqual(readUrlState({sort: 'nope:up'}, {sort: sortField}), {sort: 'created:desc'});
  });
  it('uses the canonical spelling the field returns', () => {
    const field = {type: 'string', default: 'last-28', normalize: (value) => value.replace(/^(\d+)d$/, 'last-$1')};
    assert.deepEqual(readUrlState({range: '7d'}, {range: field}), {range: 'last-7'});
  });
  it('does not write a rejected value back to the URL', () => {
    const state = readUrlState({sort: 'nope:up', level: 'x'}, {sort: sortField});
    assert.deepEqual(toUrlQuery(state, {sort: sortField}), {});
  });
});

describe('toUrlQuery', () => {
  it('omits keys equal to their default', () => {
    assert.deepEqual(toUrlQuery({page: 1, level: 'Error'}, fullSchema), {level: 'Error'});
  });
  it('writes non-default values as strings', () => {
    assert.deepEqual(
      toUrlQuery({page: 3, level: null, tags: ['a', 'b'], q: 'timeout', on: true}, fullSchema),
      {page: '3', tags: 'a,b', q: 'timeout', on: 'true'}
    );
  });
  it('round-trips valid states through readUrlState', () => {
    const states = [
      {page: 1, level: null, tags: [], q: '', on: false},
      {page: 4, level: 'Warning', tags: ['b'], q: 'retry', on: true},
      {page: 2, level: 'Debug', tags: ['a', 'b'], q: '', on: false}
    ];
    for (const state of states) {
      assert.deepEqual(readUrlState(toUrlQuery(state, fullSchema), fullSchema), state);
    }
  });
});
