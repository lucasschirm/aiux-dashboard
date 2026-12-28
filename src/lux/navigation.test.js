import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NAV_ITEMS, redirectFor, withActive} from './navigation.js';

const TITLES = {
  overview: 'Overview',
  analytics: 'Analytics',
  leaderboard: 'Leaderboard',
  feed: 'Feed',
  records: 'Records',
  incidents: 'Incidents',
  manage: 'Manage',
  logs: 'Logs'
};

const items = NAV_ITEMS(TITLES);
const activeTitles = list =>
  list.filter(item => item.active === true).map(item => item.title);

test('NAV_ITEMS lists the eight pages in design order and nothing else', () => {
  const shape = items.map(item => `${item.title}:${item.action?.path}`);
  assert.deepEqual(shape, [
    'Overview:/overview',
    'Analytics:/analytics',
    'Leaderboard:/leaderboard',
    'Feed:/feed',
    'Records:/records',
    'Incidents:/incidents',
    'Manage:/admin',
    'Logs:/logs'
  ]);
});

test('NAV_ITEMS gives every page item a navigate action and a non-empty icon', () => {
  for (const item of items) {
    assert.equal(item.action.type, 'navigate');
    assert.equal(typeof item.icon, 'string');
    assert.notEqual(item.icon, '');
  }
});

test('NAV_ITEMS builds fresh objects on each call', () => {
  const first = NAV_ITEMS(TITLES);
  const second = NAV_ITEMS(TITLES);
  assert.notEqual(first, second);
  assert.notEqual(first[0], second[0]);
});

test('withActive marks only Overview on /overview', () => {
  assert.deepEqual(activeTitles(withActive(items, '/overview')), ['Overview']);
});

test('withActive marks Records on the list path and on a record detail path', () => {
  assert.deepEqual(activeTitles(withActive(items, '/records')), ['Records']);
  assert.deepEqual(activeTitles(withActive(items, '/records/c-17')), [
    'Records'
  ]);
});

test('withActive matches at a segment boundary only', () => {
  assert.deepEqual(activeTitles(withActive(items, '/recordsx')), []);
});

test('withActive marks Incidents on the list path and on a form path', () => {
  assert.deepEqual(activeTitles(withActive(items, '/incidents')), ['Incidents']);
  assert.deepEqual(activeTitles(withActive(items, '/incidents/-1')), ['Incidents']);
});

test('withActive marks nothing for an unknown path', () => {
  assert.deepEqual(activeTitles(withActive(items, '/unknown')), []);
});

test('withActive marks nothing when the page path is undefined', () => {
  assert.deepEqual(activeTitles(withActive(items, undefined)), []);
});

test('withActive returns a new array and leaves the input untouched', () => {
  const before = JSON.stringify(items);
  const result = withActive(items, '/admin');
  assert.notEqual(result, items);
  assert.equal(JSON.stringify(items), before);
  assert.deepEqual(activeTitles(result), ['Manage']);
});

test('every page item hides the shell toolbar, because the templates render their own header', () => {
  const items = NAV_ITEMS(TITLES);
  assert.ok(items.length > 0);
  for (const item of items) assert.equal(item.hideToolbar, true, item.action.path);
});

test('redirectFor sends /home to /overview and leaves other paths alone', () => {
  assert.equal(redirectFor('/home'), '/overview');
  assert.equal(redirectFor('/home/'), '/overview');
  assert.equal(redirectFor('/overview'), undefined);
  assert.equal(redirectFor('/homework'), undefined);
  assert.equal(redirectFor(undefined), undefined);
});

