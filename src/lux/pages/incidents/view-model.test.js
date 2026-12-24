import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_QUERY, isRecordId, recordTarget, redirectTarget, toListQuery, toQueryParam} from './view-model.js';

test('list query keeps "all" distinct from the default', () => {
  assert.equal(DEFAULT_QUERY, 'active=true');
  assert.equal(toListQuery(''), 'active=true');
  assert.equal(toListQuery('all'), '');
  assert.equal(toQueryParam('active=true'), '');
  assert.equal(toQueryParam(''), 'all');
  assert.equal(toListQuery(toQueryParam('priority=1^ORDERBYnumber')), 'priority=1^ORDERBYnumber');
});

test('isRecordId', () => {
  assert.equal(isRecordId('a'.repeat(32)), true);
  assert.equal(isRecordId('-1'), true);
  assert.equal(isRecordId('abc'), false);
  assert.equal(isRecordId(undefined), false);
});

test('recordTarget', () => {
  const id = 'a'.repeat(32);
  assert.deepEqual(recordTarget({listTable: 'incident', listSysId: id}), {path: `/incidents/${id}`, newTab: false});
  assert.deepEqual(recordTarget({listTable: 'incident', listSysId: '-1'}), {path: '/incidents/-1', newTab: false});
  assert.deepEqual(recordTarget({listTable: 'incident', listSysId: id, referenceTable: 'sys_user', referenceSysId: id}),
    {href: `/sys_user.do?sys_id=${id}`, newTab: true});
  assert.equal(recordTarget({listTable: 'incident', listSysId: id, isPrimaryClick: false}).newTab, true);
  assert.equal(recordTarget({listTable: 'incident'}), null);
  assert.equal(recordTarget({listTable: 'incident', listSysId: 'abc'}), null);
  assert.equal(recordTarget({referenceTable: '../x', referenceSysId: id}), null);
});

test('redirectTarget', () => {
  const id = 'a'.repeat(32);
  assert.deepEqual(redirectTarget({type: 'TABLE', type_metadata: {table: 'incident', sys_id: id}}),
    {record: {referenceTable: 'incident', referenceSysId: id}});
  assert.deepEqual(redirectTarget({type: 'LIST', url: 'incident_list.do', type_metadata: {table: 'incident'}}), {refresh: true});
  assert.deepEqual(redirectTarget({type: 'LIST', type_metadata: {table: 'problem'}}), {href: '/problem_list.do'});
  assert.deepEqual(redirectTarget({type: 'UIPAGE', url: 'some_page.do?x=1'}), {href: '/some_page.do?x=1'});
  assert.deepEqual(redirectTarget({url: 'https://example.com/a'}), {href: 'https://example.com/a'});
  assert.deepEqual(redirectTarget({url: '/nav_to.do'}), {href: '/nav_to.do'});
  assert.equal(redirectTarget({}), null);
  assert.equal(redirectTarget(undefined), null);
});
