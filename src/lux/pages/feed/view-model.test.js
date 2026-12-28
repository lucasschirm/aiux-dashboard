import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {toFeedData} from './view-model.js';
import {loadFeed} from '../../data/feed-service.js';

// Stands in for messages(): each string is its own key, so the tests read the output directly.
const messages = {
  title: 'Feed',
  eyebrow: 'Workspace',
  heading: 'Feed',
  lead: 'Lead',
  intentActiveLabel: 'Active',
  intentActiveTip: 'Active tip',
  intentUnavailableLabel: 'Unavailable',
  intentUnavailableTip: 'Unavailable tip',
  intentNoticeTitle: 'Notice title',
  intentNoticeMessage: 'Notice message',
  previewUnknownTitle: 'Unknown title',
  previewUnknownMessage: (user) => `Unknown ${user}`,
  intentNote: 'Own note',
  intentFallbackNote: 'Fallback note',
  viewFeed: 'View feed',
  rankingSummary: (activity) => `Summary ${activity}`,
  rankingTags: () => [{label: 'Tag', tone: 'primary'}],
  guideSteps: () => [{n: 1, title: 'Step', description: 'Step text'}],
  priorityLabel: (value, importance) => `${value} (${importance})`
};

const own = await loadFeed({user: ''});
const previewed = await loadFeed({user: 'onecx_user018'});

describe('toFeedData', () => {
  it('returns the template data keys and no initial view', () => {
    const data = toFeedData(own, {user: ''}, messages);
    assert.deepEqual(Object.keys(data).sort(), ['directory', 'feed', 'guide', 'intent', 'page', 'preview', 'previewNotice', 'ranking', 'recentUsers']);
    assert.equal('initial' in data, false);
  });

  it('shows the own feed with its six ranked cards', () => {
    const data = toFeedData(own, {user: ''}, messages);
    assert.equal(data.preview.user, null);
    assert.equal(data.intent.available, true);
    assert.equal(data.feed.state, 'ready');
    assert.equal(data.feed.items.length, 6);
    assert.equal(data.feed.items[0].intentNote, 'Own note');
    assert.equal(data.feed.items[0].due, own.feed.items[0].due);
    assert.equal(data.feed.items[0].href, undefined);
  });

  it('maps the preview and marks intent unavailable with the fallback note', () => {
    const data = toFeedData(previewed, {user: 'onecx_user018'}, messages);
    assert.equal(data.preview.user, 'onecx_user018');
    assert.equal(data.intent.available, false);
    assert.equal(data.intent.notice.title, 'Notice title');
    assert.ok(data.feed.items.every((item) => item.intentNote === 'Fallback note'));
  });

  it('maps the directory, the recent users and the action label', () => {
    const data = toFeedData(own, {user: ''}, messages);
    assert.equal(data.directory.length, 30);
    assert.deepEqual(Object.keys(data.directory[0]).sort(), ['description', 'label', 'value']);
    assert.equal(data.recentUsers.state, 'ready');
    assert.equal(data.recentUsers.items.length, 6);
    assert.equal(data.recentUsers.items[0].actionLabel, 'View feed');
    assert.equal(data.recentUsers.items[0].lastSeen, own.recentUsers[0].lastSeen);
  });

  it('maps the guide steps and the simulator with labelled priorities', () => {
    const data = toFeedData(own, {user: ''}, messages);
    assert.deepEqual(data.guide.steps, [{n: 1, title: 'Step', description: 'Step text'}]);
    assert.equal(data.guide.simulator.priorities[0].label, 'P1 (10)');
    assert.equal(data.guide.simulator.priority, 'P2');
    assert.equal(data.ranking.summary, 'Summary light');
    assert.deepEqual(data.ranking.tags, [{label: 'Tag', tone: 'primary'}]);
  });

  it('maps an error to a failed feed and no cards', () => {
    const data = toFeedData(own, {user: ''}, messages, {error: true});
    assert.deepEqual(data.feed, {state: 'error', items: []});
    assert.equal(data.recentUsers.state, 'ready');
  });

  it('shows loading only before the first result', () => {
    const first = toFeedData(null, {user: ''}, messages, {loading: true});
    assert.equal(first.feed.state, 'loading');
    assert.equal(first.recentUsers.state, 'loading');
    const later = toFeedData(own, {user: ''}, messages, {loading: true});
    assert.equal(later.feed.state, 'ready');
    assert.equal(later.feed.items.length, 6);
  });

  it('shows an empty feed for a result with no cards', () => {
    const data = toFeedData({...own, feed: {items: []}}, {user: ''}, messages);
    assert.equal(data.feed.state, 'ready');
    assert.deepEqual(data.feed.items, []);
  });

  it('marks the preview as pending while a load is in flight', () => {
    assert.equal(toFeedData(own, {user: 'onecx_user018'}, messages, {loading: true}).preview.pending, true);
    assert.equal(toFeedData(own, {user: ''}, messages, {error: true}).preview.pending, false);
  });

  it('keeps the preview from the URL before the first result arrives', () => {
    const data = toFeedData(null, {user: 'onecx_user018'}, messages, {error: true});
    assert.equal(data.preview.user, 'onecx_user018');
    assert.equal(data.intent.available, false);
    assert.equal(data.recentUsers.state, 'error');
    assert.equal(data.guide.simulator, null);
  });

  it('shows the own feed when the service flags an unknown user', async () => {
    const unknown = await loadFeed({user: 'nobody_here'});
    const data = toFeedData(unknown, {user: 'nobody_here'}, messages);
    assert.equal(data.preview.user, null);
    assert.equal(data.intent.available, true);
    assert.deepEqual(data.feed.items, toFeedData(own, {user: ''}, messages).feed.items);
  });

  it('sets the unknown-user notice from the messages, with the URL value in the text', async () => {
    const unknown = await loadFeed({user: 'nobody_here'});
    const withTexts = {
      ...messages,
      previewUnknownTitle: 'User not found',
      previewUnknownMessage: (user) => `No user matches ${user}. Showing your own feed.`
    };
    const data = toFeedData(unknown, {user: 'nobody_here'}, withTexts);
    assert.deepEqual(data.previewNotice, {title: 'User not found', message: 'No user matches nobody_here. Showing your own feed.'});
  });

  it('sets no notice for a known preview, the own feed, or before the first result', async () => {
    assert.equal(toFeedData(previewed, {user: 'onecx_user018'}, messages).previewNotice, null);
    assert.equal(toFeedData(own, {user: ''}, messages).previewNotice, null);
    assert.equal(toFeedData(null, {user: 'nobody_here'}, messages, {loading: true}).previewNotice, null);
  });

  it('does not change the service result it maps', () => {
    const copy = structuredClone(own);
    toFeedData(own, {user: ''}, messages);
    assert.deepEqual(own, copy);
  });
});
