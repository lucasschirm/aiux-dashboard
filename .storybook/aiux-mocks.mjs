// Pure mock router for `/api/now/**` platform calls in Storybook.
// No browser, AIUX or Lit imports: this module runs under plain `node --test`.

const PLATFORM_PREFIX = '/api/now/';
const BASE = 'http://local';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseBody = (body) => {
  if (typeof body !== 'string') {
    return body;
  }
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};

const makeMock = ({method, matches, respond, opts}) => ({
  method,
  matches,
  status: opts.status ?? 200,
  delay: opts.delay ?? 0,
  pending: opts.pending ?? false,
  respond
});

/**
 * Mock for a widget server call: `POST /api/now/{aix|aiux_obo_service}/widget/<tag>`.
 * Resolves `{result: {data}}` for status < 400, otherwise `{error: {message}}`.
 */
export function widgetMock(tag, data, opts = {}) {
  const pattern = new RegExp(
    `^/api/now/(aix|aiux_obo_service)/widget/${escapeRegExp(tag)}$`
  );
  const status = opts.status ?? 200;
  return makeMock({
    method: 'POST',
    matches: (method, pathname) => method === 'POST' && pattern.test(pathname),
    respond: () =>
      status < 400
        ? {result: {data}}
        : {error: {message: 'Mock failure'}},
    opts
  });
}

/**
 * Mock for a REST call. A string `url` must equal the pathname; a RegExp is
 * tested against pathname + search.
 */
export function restMock(method, url, body, opts = {}) {
  const expectedMethod = method.toUpperCase();
  const matchesUrl =
    typeof url === 'string'
      ? (pathname) => pathname === url
      : (pathname, search) => url.test(pathname + search);
  return makeMock({
    method: expectedMethod,
    matches: (reqMethod, pathname, search) =>
      reqMethod === expectedMethod && matchesUrl(pathname, search),
    respond: () => body,
    opts
  });
}

export const DEFAULT_MOCKS = [
  restMock('GET', /^\/api\/now\/ui\/user\/current\/preferences/, {result: {}})
];

/**
 * Creates a router. `handle` returns `null` for non-platform URLs (pass-through),
 * otherwise `{status, body}`. Story mocks are checked before defaults.
 */
export function createMockRouter({defaults = DEFAULT_MOCKS} = {}) {
  let storyMocks = [];
  const router = {
    calls: [],
    unmocked: [],

    setStoryMocks(mocks) {
      storyMocks = [...mocks];
      router.calls.length = 0;
      router.unmocked.length = 0;
    },

    async handle({method, url, body}) {
      const parsed = new URL(url, BASE);
      const {pathname, search} = parsed;
      if (!pathname.startsWith(PLATFORM_PREFIX)) {
        return null;
      }

      const reqMethod = String(method ?? 'GET').toUpperCase();
      router.calls.push({
        method: reqMethod,
        path: pathname,
        body: parseBody(body)
      });

      const mock = [...storyMocks, ...defaults].find((candidate) =>
        candidate.matches(reqMethod, pathname, search)
      );
      if (!mock) {
        const label = `${reqMethod} ${pathname}`;
        router.unmocked.push(label);
        return {
          status: 501,
          body: {error: {message: `Unmocked platform call: ${label}`}}
        };
      }

      if (mock.pending) {
        return new Promise(() => {});
      }
      if (mock.delay > 0) {
        await sleep(mock.delay);
      }
      return {status: mock.status, body: mock.respond()};
    }
  };
  return router;
}
