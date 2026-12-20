---
name: aiux-storybook-testing
description: Use when creating or modifying any component, widget, or page component under src/lux, or when Storybook/Playwright tests fail — writes the co-located stories with mocked platform data, the Playwright spec, and server-script unit tests, and maintains the instance-free Storybook harness.
---

# AIUX Storybook testing

Every component runs in Storybook with **no ServiceNow instance**. Stories mock
every `/api/now/**` call, Playwright drives the stories, and a smoke test checks
all of them. This skill is required by AGENTS.md for any new or modified
component.

Ground truth is the code: `.storybook/`, `tests/storybook/`, and the canonical
examples in `src/lux/widgets/status-card/` and `src/lux/components/atoms/status-badge/`.

## When

- You add or change a widget (`src/lux/widgets/`) or a component
  (`src/lux/components/`, `src/lux/pages/*/components/`) that renders UI or runs a
  server script.
- You add or change a route page (`src/lux/pages/<route>/page.js`). Pages render
  through their real loader with `pageStory()` as `Pages/<Name>` stories; the
  page file set, rules and gate are in `docs/pages/conventions.md`. Layouts and
  `application.js` stay out of scope; see `references/harness-internals.md`.
- A Storybook or Playwright test fails, or the harness itself needs a change.

## File layout

| Path | Author? | Purpose |
| --- | --- | --- |
| `src/lux/<area>/<name>/index.js` | yes | Widget folder: the component (`AIUXWidgetElement`) |
| `<dir>/<name>.js` | yes | Single-file component (`AIUXElement`), e.g. `src/lux/components/atoms/status-badge/status-badge.js` |
| `<dir>/<name>.stories.js` | yes | Stories, one per state, next to the component. Imports `./index.js` or `./<name>.js` |
| `src/lux/<area>/<name>/server-script.js` | if widget | Server script (`export default function server(data, options, input)`) |
| `src/lux/<area>/<name>/server-script.test.js` | if widget | `node:test` unit tests with a fake `GlideAggregate` |
| `tests/storybook/<name>.spec.mjs` | yes | Playwright behaviour spec |
| `tests/storybook/support/story.mjs` | no | Helpers: `storiesFromFiles`, `listStories`, `openStory`, `unmocked`, `calls`, `setWidgetMock` |
| `tests/storybook/all-stories.spec.mjs` | no | Smoke + axe over every story |
| `.storybook/aiux-mocks.mjs` | no | Pure mock router and builders |
| `.storybook/` (`aiux-vite.mjs`, `main.js`, `preview.js`) | no | Harness; see references |

Stories and tests never ship from the runtime bundle: `aiux.json#build.exclude`
(`**/*.test.js`, `**/*.stories.js`) keeps them out of the bundle, and
`.nowpackignore` keeps them out of the packaged source. `.gitignore` does not
ignore them on purpose, because they are committed. Name files with those
suffixes so the exclusions match.

## Story template

Canonical files: `src/lux/widgets/status-card/status-card.stories.js` (widget with
data and mocks) and `src/lux/components/atoms/status-badge/status-badge.stories.js`
(single-file `AIUXElement` with no platform calls, meta-level empty mocks). For a
single-file component, import `./<name>.js` instead of `./index.js`.

```js
import {widgetMock} from '@playbook/mocks';   // alias to .storybook/aiux-mocks.mjs
import './index.js';                           // registers the custom element

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-card';

// Escape attribute values: render returns a string, not a Lit template.
const attr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default {
  title: 'Widgets/Status Card',          // story ids: widgets-status-card--<export>
  args: {heading: 'Open incidents', table: 'incident', filter: 'active'},
  render: ({heading, table, filter}) =>
    `<${TAG} heading="${attr(heading)}" table="${attr(table)}" filter="${attr(filter)}"></${TAG}>`
};

export const Ok = {
  parameters: {aiux: {mocks: [widgetMock(TAG, {count: 3, level: 'ok'})]}}
};
```

Rules:

- **`render` returns an HTML string**, with attribute values escaped. Storybook 11
  wraps a Lit-template render in a `DIV`, so the smoke test's content check and
  the specs' `shadowRoot` lookups fail on it.
- **Every story must resolve `parameters.aiux.mocks`, either from the meta
  (inherited) or from the story (which overrides the meta).** The preview loader
  sets `setStoryMocks(parameters.aiux?.mocks ?? [])` before each story, so a
  story that resolves to no mocks makes every platform call unmocked and fails
  the smoke test.
- **Title convention.** Every stories file must set an explicit meta `title`; it is
  required by the test harness (`storiesFromFiles()` fails without it), not only a
  convention. `Widgets/<Title Case Name>` for `src/lux/widgets/*`, and
  `Components/<Title Case Name>` for components under `src/lux/components/` or
  `src/lux/pages/*/components/` (the component library adds its level:
  `Components/Atoms/Status Badge`), and `Pages/<Name>` for route pages.
  Examples: `Widgets/Status Card` and `Components/Atoms/Status Badge`. Story ids are title plus export: `LargeCount` in
  `Widgets/Status Card` gives `widgets-status-card--large-count`.
- **No platform calls? Use meta-level `parameters: {aiux: {mocks: []}}`**, as
  `status-badge.stories.js` does. The empty list keeps any unexpected `/api/now`
  call failing the smoke test, which is the point of the check.
- **Args map to attributes.** Lit lowercases camelCase property names into
  attribute names unless the property sets `attribute:`. So `linkLabel` is the
  attribute `linklabel`, and `link-label` silently does nothing. Write the render
  template with the lowercase name: `linklabel="${attr(linkLabel)}"`.
- **Required states**, one export each.
  - Data-fetching widgets: default, loading (`pending: true`), empty or fallback
    (`DefaultHeading` with `heading: ''`), error (transport failure,
    `status: 500`), long text at 320px (`LongHeading`), and each permission state
    (script error, `{error: 'forbidden'}`, `Forbidden`). Add more for each data
    level (`Warning`, `Critical`, large numbers).
  - Presentational components: default, each optional-content variant (for
    example `WithoutLink`), and long text at 320px (`LongText`), at minimum.
- Name the tag with the widget prefix `x-2350307-dashboar-dashboard-boilerplate-`.

## Mock API (`@playbook/mocks`)

| Export | Signature | Behaviour |
| --- | --- | --- |
| `widgetMock` | `(tag, data, opts?)` | `POST /api/now/(aix\|aiux_obo_service)/widget/<tag>` returns `{result: {data}}`; status >= 400 returns `{error: {message: 'Mock failure'}}` |
| `restMock` | `(method, url, body, opts?)` | String `url` matches the pathname exactly; a RegExp is tested against pathname + search |
| `DEFAULT_MOCKS` | array | Preferences `GET` returns `{result: {}}` ("unset") for every story |

`opts`: `{status = 200, delay = 0, pending = false}`. `pending` never settles
(loading state). `delay` holds the response (in-flight state).

Unmatched `/api/now/` calls return `501` and are recorded in `unmocked`. The
smoke test fails and names the request (`GET /api/now/table/incident`). Do not
add a catch-all mock to hide one.

**Errors.** Two different cases:
- A script-level error (the server script sets `data.error = 'forbidden'`) is
  HTTP 200 with the payload: `widgetMock(TAG, {error: 'forbidden'})`.
- A transport failure (HTTP 500) is `widgetMock(TAG, null, {status: 500})`.
  `server.get` resolves `undefined` for it; it does not throw.

**Request shape.** `this.server.get(input)` POSTs `{input, options, context}`.
`input` is the argument passed to `server.get` (for example `{offset}`).
`options` holds the element's public, non-state properties. On the server these
arrive as `server(data, options, input)`. Read them in specs with
`calls(page, '/widget/')`, for example `body.input` and `body.options`. See
"Server receives widget options" in `status-card.spec.mjs`.

**Sequential responses.** `widgetMock` returns the same payload for every call,
so one story shows one data state. For multi-step flows (pagination, refresh),
change the mock in the spec between steps with `setWidgetMock`. It clears the
call log, so read the log before the change if you need earlier calls.

Mocks apply per story (loader in `.storybook/preview.js`). `DEFAULT_MOCKS`
always apply after the story's mocks. Mocks hold functions, so change them at
runtime with the helpers, never through `page.evaluate`.

## Playwright helpers (`tests/storybook/support/story.mjs`)

| Helper | Use |
| --- | --- |
| `openStory(page, id, {width?})` | Opens the story, waits for render, throws on Storybook's error display, returns `{errors}` with the uncaught page errors and console errors seen since the call (a failed widget render is logged as a console error) |
| `setWidgetMock(page, tag, data, opts?)` | Replaces the current story's mocks with one widget mock. Clears the call and unmocked logs |
| `calls(page, pathPart?)` | Recorded `{method, path, body}` platform calls, filtered by path substring |
| `unmocked(page)` | Requests with no matching mock |
| `bootUnmocked(page)` | Unmocked requests the runtime made while booting, before the first story loader; the smoke test asserts it is empty |
| `storiesFromFiles()` | Every story declared in `src/lux/**/*.stories.js`, read from the CSF files at collection time. The smoke test builds one test per story from it, so it needs no server. Throws, naming the file, if a stories file has no meta `title` |
| `listStories(request)` | Every story entry from `/index.json` (used by the drift test, which checks it against `storiesFromFiles()`) |

## Playwright spec template

Canonical file: `tests/storybook/status-card.spec.mjs`.

```js
import {expect, test} from '@playwright/test';
import {calls, openStory, setWidgetMock} from './support/story.mjs';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-card';
const HOST = TAG;   // the widget is the light-DOM host; its content is in the shadow root

test('Error offers Retry that recovers', async ({page}) => {
  await openStory(page, 'widgets-status-card--error');
  await expect(page.getByRole('alert')).toHaveText('Could not load status.');

  await setWidgetMock(page, TAG, {count: 5, level: 'ok'});
  await page.locator(HOST).getByRole('button', {name: 'Retry'}).click();

  await expect(page.getByText('5', {exact: true})).toBeVisible();
});
```

- One `test` per behaviour. Assert roles and visible text first; use
  `toHaveClass` or `toHaveCSS` only for pinned mappings.
- For a request count, call `setWidgetMock` first (it clears the log), then act,
  then `expect(await calls(page, '/widget/')).toHaveLength(1)`. If the initial
  load is in play, wait for the rendered value before reading the log.
- Locators pierce the open shadow root: `page.getByRole(...)` reaches widget
  internals. `page.locator(HOST)` scopes to one component.
- Keyboard: focus the control, press Enter, and assert focus afterwards
  (`toBeFocused()`), not only the outcome.
- Focus when the control disappears (for example "Show more" on the last page):
  move focus to a logical next target, such as the first newly added item, or the
  list heading with `tabindex="-1"`. Assert it in the spec:

  ```js
  await setWidgetMock(page, TAG, {incidents: moreRows, hasMore: false});
  await page.locator(HOST).getByRole('button', {name: 'Show more'}).click();
  await expect(page.locator(HOST).getByRole('heading', {name: 'Incidents'})).toBeFocused();
  ```
- Layout: `openStory(page, id, {width: 320})`, then check
  `section.scrollWidth > section.clientWidth` is false.

## Server-script unit test template

Canonical file: `src/lux/widgets/status-card/server-script.test.js`.

```js
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import server from './server-script.js';

function installGlideAggregate({count = 0, hasNext = true, canRead = true} = {}) {
  globalThis.GlideAggregate = class {
    constructor(table) { /* record table */ }
    canRead() { return canRead; }
    addEncodedQuery(q) { /* record q */ }
    addAggregate() {}
    query() {}
    next() { return hasNext; }
    getAggregate() { return String(count); }
  };
}

const run = (options = {}) => { const data = {}; server(data, options, {}); return data; };

describe('status-card server script', () => {
  it('rejects a table outside the allowlist without constructing GlideAggregate', () => {
    installGlideAggregate({count: 2});
    assert.equal(run({table: 'sys_user'}).error, 'unsupported_table');
  });
});
```

- Fake every Glide class the script uses (`GlideAggregate`, `GlideRecord`, `gs`)
  on `globalThis`. Record each call (`addEncodedQuery`, `addQuery`, `setLimit`,
  `chooseWindow`, `query`) and assert on the record.
- List script (`GlideRecord`) sketch; record calls in `this.calls`:

  ```js
  globalThis.GlideRecord = class {
    constructor(table) { this.table = table; this.calls = []; }
    canRead() { return true; }
    addQuery(f, v) { this.calls.push(['addQuery', f, v]); }
    chooseWindow(first, last) { this.calls.push(['chooseWindow', first, last]); }
    query() { this.calls.push(['query']); }
    next() { return false; }   // true per row, then getValue(name)
  };
  ```
- Every client value (`input` and `options`) is untrusted. Map it through a fixed
  allowlist or validate it as a number. Never pass it into `addEncodedQuery`, a
  table name or a field name. Reject bad values before building any query.
- Test every boundary, every allowlist rejection (assert no query was built),
  and `canRead() === false` returning `forbidden`. `src/**/*.test.js` runs under
  `pnpm run test:unit`.

## Security rules for server scripts

- Never pass a client-supplied string into `addEncodedQuery`, and never use one
  as a table name. Map a client key through a fixed allowlist object, for example
  `FILTERS = {active: 'active=true'}`. Unknown keys set `data.error` and return
  before any `GlideAggregate` is built.
- `canRead()` on a `GlideAggregate` is a table-level check only: it blocks users
  with no read access to the table, but aggregate counts still include rows hidden
  by row-level (conditional or scripted) ACLs. Use aggregate totals only where
  revealing the total to anyone with table read is acceptable. For per-row-ACL
  counts use `GlideRecordSecure` (or another ACL-aware approach). On no read
  access, return `data.error = 'forbidden'`.
- Read `options?.` defensively; the client may omit it.

## Accessibility and theme rules

- Keep the focused control in the DOM during reloads: `aria-disabled` (never
  `disabled`) on a busy Refresh, `aria-busy` on the section.
- `axe` runs in the smoke test with real theme colours. Never shrink its
  `withTags` list or exclude elements to pass.
- Use `aiux-` classes and Tailwind only. No `--now-*` tokens.
- Every user-visible string goes through `i18n.getMessage('<literal>')`. Import it
  in the component: `import {i18n} from '@servicenow/aiux/aiux-services';`. Pass
  literal strings only, no variables.
- When a control disappears, move focus to a logical next target (the first newly
  added item, or the list heading with `tabindex="-1"`). Never leave focus on
  `document.body`.

## Commands

- `pnpm run storybook`: dev server on http://localhost:6006.
- `pnpm run test:unit`: `node --test` over `src/**/*.test.js`.
- `pnpm run test:stories`: Playwright over `tests/storybook/`. It starts a fresh
  Storybook from this worktree. It does not reuse a running server unless you set
  `PW_REUSE_STORYBOOK=1`, because a server on the port may belong to another
  worktree. Set `STORYBOOK_PORT=<port>` to run several worktrees side by side.
- `pnpm exec playwright test tests/storybook/<name>.spec.mjs`: one spec.
- `pnpm test`: unit then stories. `pnpm lint`. `pnpm build` (fails only on missing
  instance credentials; record that and continue).

## Definition of Done

- [ ] A story export for every required state, each resolving `parameters.aiux.mocks`.
- [ ] A Playwright spec with a test for each behaviour and each state.
- [ ] A `server-script.test.js` for each server script (allowlists, boundaries, `forbidden`).
- [ ] `pnpm test` green (smoke: no errors, no unmocked calls, axe clean; all specs).
- [ ] `pnpm lint` and `pnpm build` green (credentials-only build failure excepted).
- [ ] Nothing new ships: no stories, specs or harness files in `dist/`.
- [ ] `git status` shows no leftovers: delete `src/fluent/generated/keys.ts` if it
      appears (`.storybook/storybook.lock` is git-ignored).

## Troubleshooting

See `references/harness-internals.md` when Storybook fails to boot, a platform
call behaves unexpectedly, or `@servicenow/aiux` changes version.
