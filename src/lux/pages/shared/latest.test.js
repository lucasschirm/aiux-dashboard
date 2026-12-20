import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createLatest} from './latest.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return {promise, resolve, reject};
}

describe('createLatest', () => {
  it('marks an earlier call stale when a later call started before it settled', async () => {
    const latest = createLatest();
    const first = deferred();
    const second = deferred();
    const firstOutcome = latest(first.promise);
    const secondOutcome = latest(second.promise);
    second.resolve('new');
    assert.deepEqual(await secondOutcome, {current: true, value: 'new'});
    first.resolve('old');
    assert.deepEqual(await firstOutcome, {current: false, value: 'old'});
  });

  it('keeps a call current when it is the newest and settles last', async () => {
    const latest = createLatest();
    const only = deferred();
    const outcome = latest(only.promise);
    only.resolve(7);
    assert.deepEqual(await outcome, {current: true, value: 7});
  });

  it('rejects a current failure so the caller can show it', async () => {
    const latest = createLatest();
    const failing = deferred();
    const outcome = latest(failing.promise);
    failing.reject(new Error('boom'));
    await assert.rejects(outcome, /boom/);
  });

  it('swallows a stale failure instead of rejecting', async () => {
    const latest = createLatest();
    const stale = deferred();
    const newer = deferred();
    const staleOutcome = latest(stale.promise);
    const newerOutcome = latest(newer.promise);
    newer.resolve('fresh');
    stale.reject(new Error('late'));
    assert.deepEqual(await staleOutcome, {current: false, value: undefined});
    assert.deepEqual(await newerOutcome, {current: true, value: 'fresh'});
  });

  it('invalidate makes every pending call stale, including a failing one', async () => {
    const latest = createLatest();
    const pending = deferred();
    const failing = deferred();
    const pendingOutcome = latest(pending.promise);
    const failingOutcome = latest(failing.promise);
    latest.invalidate();
    pending.resolve('late value');
    failing.reject(new Error('late failure'));
    assert.deepEqual(await pendingOutcome, {current: false, value: 'late value'});
    assert.deepEqual(await failingOutcome, {current: false, value: undefined});
  });

  it('calls made after invalidate are current again', async () => {
    const latest = createLatest();
    latest.invalidate();
    const fresh = deferred();
    const outcome = latest(fresh.promise);
    fresh.resolve('ok');
    assert.deepEqual(await outcome, {current: true, value: 'ok'});
  });
});
