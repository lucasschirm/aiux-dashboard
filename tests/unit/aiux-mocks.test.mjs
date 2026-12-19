import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  widgetMock,
  restMock,
  DEFAULT_MOCKS,
  createMockRouter
} from '../../.storybook/aiux-mocks.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('widgetMock matches legacy and REST endpoints for its tag only', async () => {
  const router = createMockRouter({defaults: []});
  router.setStoryMocks([widgetMock('x-a', {count: 3})]);

  const legacy = await router.handle({
    method: 'POST',
    url: '/api/now/aix/widget/x-a',
    body: {input: {}, options: {}, context: {}}
  });
  assert.deepEqual(legacy, {status: 200, body: {result: {data: {count: 3}}}});

  const rest = await router.handle({
    method: 'POST',
    url: '/api/now/aiux_obo_service/widget/x-a',
    body: {input: {}, options: {}, context: {}}
  });
  assert.deepEqual(rest, {status: 200, body: {result: {data: {count: 3}}}});

  const prefixOnly = await router.handle({
    method: 'POST',
    url: '/api/now/aix/widget/x-ab',
    body: {}
  });
  assert.equal(prefixOnly.status, 501);
});

test('widgetMock with status 500 returns error body', async () => {
  const router = createMockRouter({defaults: []});
  router.setStoryMocks([widgetMock('x-a', {count: 3}, {status: 500})]);

  const res = await router.handle({
    method: 'POST',
    url: '/api/now/aix/widget/x-a',
    body: {}
  });
  assert.deepEqual(res, {status: 500, body: {error: {message: 'Mock failure'}}});
});

test('unmatched platform call returns 501 and is recorded', async () => {
  const router = createMockRouter({defaults: []});

  const res = await router.handle({
    method: 'GET',
    url: '/api/now/table/incident?sysparm_limit=1'
  });
  assert.equal(res.status, 501);
  assert.equal(
    res.body.error.message,
    'Unmocked platform call: GET /api/now/table/incident'
  );
  assert.deepEqual(router.unmocked, ['GET /api/now/table/incident']);
});

test('non-platform URLs pass through', async () => {
  const router = createMockRouter({defaults: DEFAULT_MOCKS});

  const res = await router.handle({
    method: 'GET',
    url: 'http://localhost:6006/assets/x.js'
  });
  assert.equal(res, null);
  assert.equal(router.calls.length, 0);
});

test('default preferences mock returns unset', async () => {
  const router = createMockRouter({defaults: DEFAULT_MOCKS});

  const res = await router.handle({
    method: 'GET',
    url: '/api/now/ui/user/current/preferences?sysparm_pref_name=x'
  });
  assert.deepEqual(res, {status: 200, body: {result: {}}});
});

test('story mock overrides default', async () => {
  const router = createMockRouter({defaults: DEFAULT_MOCKS});
  router.setStoryMocks([
    restMock('GET', /^\/api\/now\/ui\/user\/current\/preferences/, {result: {x: 'dark'}})
  ]);

  const res = await router.handle({
    method: 'GET',
    url: '/api/now/ui/user/current/preferences?sysparm_pref_name=x'
  });
  assert.deepEqual(res, {status: 200, body: {result: {x: 'dark'}}});
});

test('setStoryMocks replaces mocks and clears logs', async () => {
  const router = createMockRouter({defaults: []});
  router.setStoryMocks([widgetMock('x-a', {count: 1})]);
  await router.handle({method: 'POST', url: '/api/now/aix/widget/x-a', body: {}});
  await router.handle({method: 'GET', url: '/api/now/table/incident'});
  assert.equal(router.calls.length, 2);
  assert.equal(router.unmocked.length, 1);

  router.setStoryMocks([]);
  assert.deepEqual(router.calls, []);
  assert.deepEqual(router.unmocked, []);

  const res = await router.handle({method: 'POST', url: '/api/now/aix/widget/x-a', body: {}});
  assert.equal(res.status, 501);
});

test('records parsed JSON body', async () => {
  const router = createMockRouter({defaults: []});
  router.setStoryMocks([widgetMock('x-a', {})]);

  await router.handle({
    method: 'POST',
    url: '/api/now/aix/widget/x-a',
    body: '{"input":{},"options":{"table":"incident"}}'
  });
  assert.equal(router.calls[0].body.options.table, 'incident');
  assert.equal(router.calls[0].method, 'POST');
  assert.equal(router.calls[0].path, '/api/now/aix/widget/x-a');
});

test('pending mock never settles', async () => {
  const router = createMockRouter({defaults: []});
  router.setStoryMocks([widgetMock('x-a', {}, {pending: true})]);

  const result = await Promise.race([
    router.handle({method: 'POST', url: '/api/now/aix/widget/x-a', body: {}}),
    sleep(50).then(() => 'timeout')
  ]);
  assert.equal(result, 'timeout');
});
