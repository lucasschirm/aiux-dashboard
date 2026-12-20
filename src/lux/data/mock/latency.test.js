import {afterEach, describe, it, mock} from 'node:test';
import assert from 'node:assert/strict';
import {mockLatency, resetMockLatency, setMockLatency} from './latency.js';

afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
  resetMockLatency();
});

describe('mockLatency', () => {
  it('schedules no timer when the sequence is unset or zero', async () => {
    const timer = mock.method(globalThis, 'setTimeout');
    await mockLatency();
    setMockLatency([0]);
    await mockLatency();
    await mockLatency();
    assert.equal(timer.mock.callCount(), 0);
  });

  it('schedules a timer of the call latency and resolves only when it fires', async () => {
    mock.timers.enable({apis: ['setTimeout']});
    setMockLatency([50]);
    let done = false;
    const pending = mockLatency().then(() => {
      done = true;
    });
    mock.timers.tick(49);
    await Promise.resolve();
    assert.equal(done, false);
    mock.timers.tick(1);
    await pending;
    assert.equal(done, true);
  });

  it('applies each value to its own call and then stops waiting', async () => {
    mock.timers.enable({apis: ['setTimeout']});
    setMockLatency([0, 20]);
    await mockLatency();
    const second = mockLatency();
    mock.timers.tick(20);
    await second;
    const timer = mock.method(globalThis, 'setTimeout');
    await mockLatency();
    assert.equal(timer.mock.callCount(), 0);
  });

  it('treats negative and non-numeric values as zero', async () => {
    const timer = mock.method(globalThis, 'setTimeout');
    setMockLatency([-5, 'slow']);
    await mockLatency();
    await mockLatency();
    assert.equal(timer.mock.callCount(), 0);
  });

  it('restarts the sequence when it is set again', async () => {
    mock.timers.enable({apis: ['setTimeout']});
    setMockLatency([10]);
    const first = mockLatency();
    mock.timers.tick(10);
    await first;
    setMockLatency([10]);
    let done = false;
    const again = mockLatency().then(() => {
      done = true;
    });
    await Promise.resolve();
    assert.equal(done, false);
    mock.timers.tick(10);
    await again;
    assert.equal(done, true);
  });
});
