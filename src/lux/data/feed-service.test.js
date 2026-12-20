import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {loadFeed} from './feed-service.js';
import {EMPTY_USER, fatiguePenalty, scoreCard} from './feed-mock.js';

describe('loadFeed', () => {
  it('returns the template data parts for the own feed', async () => {
    const result = await loadFeed({user: ''});
    assert.deepEqual(Object.keys(result).sort(), ['directory', 'feed', 'guide', 'intent', 'preview', 'ranking', 'recentUsers']);
    assert.equal(result.preview.user, null);
    assert.equal(result.intent.available, true);
    assert.equal(result.feed.items.length, 6);
  });

  it('lists 30 directory users from onecx_user001 to onecx_user030', async () => {
    const {directory} = await loadFeed();
    assert.equal(directory.length, 30);
    assert.equal(directory[0].value, 'onecx_user001');
    assert.equal(directory[29].value, 'onecx_user030');
    assert.equal(directory[17].label, 'OneCX User018');
  });

  it('ranks six cards 1..6 by final score, highest first', async () => {
    const {feed} = await loadFeed({user: 'onecx_user018'});
    assert.deepEqual(feed.items.map((item) => item.rank), [1, 2, 3, 4, 5, 6]);
    const finals = feed.items.map((item) => item.scores.final);
    assert.deepEqual([...finals].sort((a, b) => b - a), finals);
  });

  it('gives a previewed user the same cards every time, and different users different cards', async () => {
    const first = await loadFeed({user: 'onecx_user018'});
    const again = await loadFeed({user: 'onecx_user018'});
    const other = await loadFeed({user: 'onecx_user019'});
    assert.deepEqual(again.feed.items, first.feed.items);
    assert.notDeepEqual(
      other.feed.items.map((item) => item.id).sort(),
      first.feed.items.map((item) => item.id).sort()
    );
  });

  it('scores each card with the guide arithmetic', async () => {
    const {feed} = await loadFeed({user: ''});
    for (const item of feed.items) {
      const {importance, intent, time, exposures, boost} = item.scores;
      const expected = scoreCard({importance, intent, time, exposures, boost});
      assert.equal(item.scores.core, expected.core);
      assert.equal(item.scores.fatigue, expected.fatigue);
      assert.equal(item.scores.final, expected.final);
      assert.ok(item.scores.final >= 0 && item.scores.final <= 100);
    }
  });

  it('uses the fallback intent sub-score for a previewed user and marks intent unavailable', async () => {
    const {feed, intent} = await loadFeed({user: 'onecx_user018'});
    assert.equal(intent.available, false);
    assert.ok(feed.items.every((item) => item.scores.intent === 5));
  });

  it('shows the own feed and flags an unknown user', async () => {
    const unknown = await loadFeed({user: 'nobody_here'});
    const own = await loadFeed({user: ''});
    assert.equal(unknown.preview.user, null);
    assert.equal(unknown.preview.unknown, true);
    assert.equal(unknown.intent.available, true);
    assert.deepEqual(unknown.feed.items, own.feed.items);
  });

  it('does not flag an empty user value as unknown', async () => {
    const {preview} = await loadFeed({user: ''});
    assert.equal(preview.unknown, false);
  });

  it('gives the empty user no cards', async () => {
    const {feed, preview} = await loadFeed({user: EMPTY_USER});
    assert.equal(preview.user, EMPTY_USER);
    assert.deepEqual(feed.items, []);
  });

  it('lists the six most recently seen users, newest first, without the empty user', async () => {
    const {recentUsers} = await loadFeed();
    assert.equal(recentUsers.length, 6);
    assert.ok(recentUsers.every((user) => user.value !== EMPTY_USER));
    const times = recentUsers.map((user) => Date.parse(user.lastSeen));
    assert.deepEqual([...times].sort((a, b) => b - a), times);
    assert.match(recentUsers[0].lastSeen, /^2026-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  });

  it('returns a fresh object on each call, so callers cannot change the dataset', async () => {
    const first = await loadFeed();
    first.directory.pop();
    const second = await loadFeed();
    assert.equal(second.directory.length, 30);
  });
});

describe('scoring arithmetic', () => {
  it('steps the fatigue penalty by exposures', () => {
    assert.deepEqual([0, 2, 3, 4, 5, 6, 7, 9, 10].map(fatiguePenalty), [0, 0, 5, 5, 10, 10, 20, 20, 30]);
  });

  it('exempts importance 8 or time 8 from fatigue and bounds the final score', () => {
    assert.equal(scoreCard({importance: 8, intent: 5, time: 2, exposures: 12, boost: 0}).fatigue, 0);
    assert.equal(scoreCard({importance: 2, intent: 5, time: 8, exposures: 12, boost: 0}).fatigue, 0);
    assert.equal(scoreCard({importance: 10, intent: 10, time: 10, exposures: 0, boost: 30}).final, 100);
    assert.equal(scoreCard({importance: 0, intent: 0, time: 0, exposures: 30, boost: 0}).final, 0);
  });
});
