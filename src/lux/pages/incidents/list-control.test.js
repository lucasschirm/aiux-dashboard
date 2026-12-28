import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listControlHref} from './list-control.js';

const ID = 'a'.repeat(32);

test('listControlHref links a list control by its sys_id', () => {
  assert.equal(listControlHref(ID), `/sys_ui_list_control.do?sys_id=${ID}`);
  assert.equal(listControlHref('0123456789abcdef0123456789abcdef'), '/sys_ui_list_control.do?sys_id=0123456789abcdef0123456789abcdef');
});

test('listControlHref has no link without a record', () => {
  assert.equal(listControlHref(null), null);
  assert.equal(listControlHref(undefined), null);
  assert.equal(listControlHref(''), null);
  assert.equal(listControlHref('-1'), null);
});

test('listControlHref rejects ids that are not 32 lowercase hex characters', () => {
  assert.equal(listControlHref('A'.repeat(32)), null);
  assert.equal(listControlHref('a'.repeat(31)), null);
  assert.equal(listControlHref('a'.repeat(33)), null);
  assert.equal(listControlHref(`${ID}&x=1`), null);
  assert.equal(listControlHref(`/${ID}`), null);
  assert.equal(listControlHref(`${ID}\n`), null);
  assert.equal(listControlHref(42), null);
});
