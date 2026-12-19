# Storybook Playbook Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run and test every AIUX component locally in Storybook, with no ServiceNow instance. Playwright drives Storybook to validate components. A project skill and AGENTS.md rules make stories and tests mandatory for new and modified components.

**Architecture:** Storybook 11 (`@storybook/web-components-vite`) loads the real `@servicenow/aiux` runtime. A Vite preset in `.storybook/` carries the build adjustments proven in the 2026-12-18 spike. A mock router answers every `/api/now/**` call; it is wired through the framework's public `registerFetchInterceptor` and a `window.fetch` wrapper, and stories declare their own mocks. Playwright starts Storybook and runs two kinds of check. A smoke spec visits every story and checks it renders, throws no errors, makes no unmocked calls and passes axe. Per-component specs check behaviour.

**Tech Stack:**
- Storybook 11 with `@storybook/web-components-vite` and `@storybook/addon-a11y`
- Vite (the major that Storybook 11 declares as a peer)
- `@playwright/test` ^1.66 and `@axe-core/playwright` ^4
- `node:test` for pure logic and server scripts
- `@servicenow/aiux` (`latest`; lockfile currently resolves 23.41.7), Lit 3

**Spec:** This plan has no separate spec document. The requirements are:
- the user's request of 2026-12-19: a dummy component, Storybook configuration, a Playwright test that validates components through Storybook, a `.claude/skills` skill for maintaining stories and tests, and AGENTS.md rules
- the spike findings from 2026-12-18, summarised below.

**Spike findings (why the harness looks the way it does):**
1. Compile app code with the framework's own transform, `createSwcRollupPlugin` from `@servicenow/aiux/aiux-commons/swc-transform` (legacy decorators). Plain esbuild decorators differ.
2. Stub three private packages with exactly the exports listed in `node_modules/@servicenow/aiux/public-dev-server/server/src/resolve-hook.js` (`SSR_STUB_SOURCE`): `@servicenow/ui-analytics-integrator`, `@servicenow/analytics-query-contract` and `@servicenow/mobile-app-bridge-lit`.
3. Rewrite the literal `process.env.AIUX_VERSION` to `undefined` in a transform. **Never** use Vite `define` for it: that creates a fake `process` global, which makes the framework's `isNode` check true and crashes.
4. Pre-bundle the CJS deps `@adobe/leonardo-contrast-colors`, `sn-http-request` and `sanitize-html`. Exclude `@servicenow/aiux` itself from pre-bundling (it uses top-level await and dynamic `vN` imports).
5. The base styles come from the platform sheet `node_modules/@servicenow/aiux/components/core/src/styles/tailwindStyles.css`.
   - It must be served as **raw CSS**; Vite wraps a `.css` URL as JS. Point `globalThis.__TAILWIND_CSS_URL__` at it.
   - It has no plain `.btn`, `.card` or `.badge`. Use the `aiux-` classes (`aiux-btn`, `aiux-card`, `aiux-badge-*`).
   - App-only and arbitrary-value classes need the per-app delta sheet from `buildAppTailwind`, exposed through `globalThis.__APP_TAILWIND_CSS_URL__`.
6. Widget server calls are `POST /api/now/aix/widget/<tag>` (or `/api/now/aiux_obo_service/widget/<tag>`) with body `{input, options, context}`; the response is `{result: {data}}`. `this.server.get()` resolves `undefined` on a non-OK or unparseable response; it does not throw.
7. theme-service calls `window.fetch('/api/now/ui/user/current/preferences?...')`. HTTP 200 `{"result":{}}` means "unset".
8. Something lazily imports `/aiux/assets/core/aiel.js`. Serve an empty ES module there. `fonts.css` expects fonts under `/aiux/assets/core/fonts/`.

## Global Constraints

- Node `>=24.14.1` (`engines`); package manager `pnpm`. Always run `pnpm run <script>`.
- No story, test or Storybook code may contact a ServiceNow instance. Every `/api/now/**` request is mocked or fails the smoke test.
- `@servicenow/aiux` stays `"latest"` in `package.json` (user decision, 2026-12-19). `pnpm-lock.yaml` fixes the resolved version, so it only changes on a lockfile refresh. Because the harness depends on that package's internals, the smoke test is the upgrade guard. After any change to the resolved `@servicenow/aiux` version, run `pnpm test` (see the skill's upgrade section).
- Storybook packages share one major, 11. If `pnpm view storybook@11 version` finds nothing, stop and ask the user.
- Widget tags start with `x-2350307-dashboar-dashboard-boilerplate-`.
- Components extend `AIUXElement` or `AIUXWidgetElement` from `@servicenow/aiux/aiux-components-core`, never `LitElement`. Guard browser-only work with `isServer` from `lit`.
- Styling uses Tailwind + DaisyUI `aiux-` classes only; no `--now-*` tokens.
- Every user-visible string goes through `i18n.getMessage()` from `@servicenow/aiux/aiux-services`.
- Story, test and harness files never ship. They are excluded through `aiux.json#build.exclude`, `.nowpackignore` and `.gitignore` (generated output only).
- Storybook telemetry is off (`core.disableTelemetry: true`).
- Each task ends with `pnpm lint`, `pnpm test` and `pnpm build` passing. `pnpm build` (`now-sdk build`) is local. If it fails **only** because instance credentials are missing, record that in the task report and continue.

## Review Focus

1. **A story makes a platform call it didn't mock.** It must fail the smoke test with the request named, not 404 quietly. Pinned in Task 1 (router unit test) and Task 2 (smoke assertion).
2. **Mocks leak between stories.** Story B must never see story A's mocks or call log. Pinned in Task 1 (`setStoryMocks` replace test).
3. **Refresh is clicked twice quickly.** Exactly one extra server request goes out (in-flight guard). Pinned in Task 3 (Playwright).
4. **A long heading at 320px viewport.** The card reflows with no horizontal overflow (WCAG 1.4.10). Pinned in Task 3 (Playwright).
5. **A client-supplied `table` option reaches the server script.** Only allowlisted tables are queried, and ACL denial returns `forbidden`. Pinned in Task 3 (server-script unit tests).

---

## File Structure

| Path | Responsibility |
|---|---|
| `.storybook/main.js` | Storybook config: framework, stories glob, addons, static dirs, `viteFinal` → preset |
| `.storybook/aiux-vite.mjs` | Vite preset for the AIUX runtime (spike findings 1–5) + app Tailwind delta generation |
| `.storybook/aiux-mocks.mjs` | Pure mock router + mock builders (no browser or AIUX imports, so it is unit-testable in Node) |
| `.storybook/install-aiux-mocks.js` | Browser wiring: router → `registerFetchInterceptor` + `window.fetch` |
| `.storybook/preview.js` | Sets style globals, installs mocks, a loader applies `parameters.aiux.mocks` per story, exposes `window.__aiuxMocks` |
| `.storybook/static/aiux/assets/core/aiel.js` | Empty ES module stub (finding 8) |
| `.storybook/.generated/` | Generated app Tailwind delta (gitignored) |
| `tests/unit/aiux-mocks.test.mjs` | Router unit tests |
| `tests/storybook/support/story.mjs` | Playwright helpers |
| `tests/storybook/all-stories.spec.mjs` | Smoke + axe over every story |
| `tests/storybook/<component>.spec.mjs` | Per-component behaviour specs |
| `playwright.config.mjs` | Playwright config that starts Storybook |
| `src/lux/widgets/hello-world/hello-world.stories.js` | Stories for the existing widget |
| `src/lux/widgets/status-card/{index.js,server-script.js,server-script.test.js,status-card.stories.js}` | The dummy widget |
| `.claude/skills/aiux-storybook-testing/SKILL.md` (+ `references/harness-internals.md`) | Skill for creating and maintaining stories and tests |
| `AGENTS.md`, `.claude/CLAUDE.md` | Rules + skill registration |

---

### Task 1: Mock router (pure, unit-tested)

**Files:**
- Create: `.storybook/aiux-mocks.mjs`
- Test: `tests/unit/aiux-mocks.test.mjs`
- Modify: `package.json` (script `test:unit`)

**Interfaces:**
- Produces, all named exports of `.storybook/aiux-mocks.mjs`:
  - `widgetMock(tag: string, data: any, opts?: {status?: number = 200, delay?: number = 0, pending?: boolean = false}) → Mock`
    - The URL matches `^/api/now/(aix|aiux_obo_service)/widget/<escaped tag>$` and the method is `POST`.
    - The body is `{result: {data}}` when `status < 400`, otherwise `{error: {message: 'Mock failure'}}`.
  - `restMock(method: string, url: string | RegExp, body: any, opts?: {status?, delay?, pending?}) → Mock`
    - A string `url` must equal the pathname. A RegExp is tested against pathname+search.
  - `DEFAULT_MOCKS: Mock[]`, which is `[restMock('GET', /^\/api\/now\/ui\/user\/current\/preferences/, {result: {}})]`.
  - `createMockRouter({defaults?: Mock[]}) → Router`
  - `Router.setStoryMocks(mocks: Mock[]): void` replaces the story mocks and clears `calls` and `unmocked`.
  - `Router.handle({method, url, body}) → Promise<{status: number, body: any} | null>`
    - `url` may be absolute or relative. `body` may be a JSON string, an object or undefined.
    - Returns `null` for non-`/api/now/` paths (pass-through).
    - Matching order: story mocks, then defaults; the first match wins.
    - An unmatched `/api/now/` request returns `{status: 501, body: {error: {message: 'Unmocked platform call: <METHOD> <pathname>'}}}` and appends `'<METHOD> <pathname>'` to `unmocked`.
    - `pending` returns a promise that never settles.
  - `Router.calls: Array<{method: string, path: string, body: any}>` holds every handled `/api/now/` request, with the body JSON-parsed when possible.
  - `Router.unmocked: string[]`

- [ ] **Step 1: Write the failing tests** in `tests/unit/aiux-mocks.test.mjs` (`node:test` + `node:assert/strict`):
  - `widgetMock matches legacy and REST endpoints for its tag only`: both `/api/now/aix/widget/x-a` and `/api/now/aiux_obo_service/widget/x-a` give 200 `{result:{data:{count:3}}}`. `/api/now/aix/widget/x-ab` is unmocked (501).
  - `widgetMock with status 500 returns error body`: `{status:500, body:{error:{message:'Mock failure'}}}`.
  - `unmatched platform call returns 501 and is recorded`: `GET /api/now/table/incident?sysparm_limit=1`. `unmocked` deep-equals `['GET /api/now/table/incident']`.
  - `non-platform URLs pass through`: `handle({method:'GET', url:'http://localhost:6006/assets/x.js'})` gives `null`, and `calls.length === 0`.
  - `default preferences mock returns unset`: `GET /api/now/ui/user/current/preferences?sysparm_pref_name=x` gives `{status:200, body:{result:{}}}`.
  - `story mock overrides default`: a story `restMock('GET', /preferences/, {result:{x:'dark'}})` wins.
  - `setStoryMocks replaces mocks and clears logs`: after a call and an unmocked hit, `setStoryMocks([])` leaves `calls` and `unmocked` empty and the old mock no longer matches.
  - `records parsed JSON body`: body string `'{"input":{},"options":{"table":"incident"}}'` gives `calls[0].body.options.table === 'incident'`.
  - `pending mock never settles`: `Promise.race([handle(...), sleep(50).then(() => 'timeout')])` gives `'timeout'`.
- [ ] **Step 2: Add the script** `"test:unit": "node --test \"src/**/*.test.js\" \"tests/unit/**/*.test.mjs\""`. Run `pnpm run test:unit`. Expected: FAIL (cannot find module `.storybook/aiux-mocks.mjs`).
- [ ] **Step 3: Implement** `.storybook/aiux-mocks.mjs` per the Interfaces block. Escape the tag with a RegExp-escape helper. Parse the URL with `new URL(url, 'http://local')`.
- [ ] **Step 4: Run** `pnpm run test:unit`. Expected: all 9 tests PASS. Then run `pnpm lint`. Expected: no errors.
- [ ] **Step 5: Commit** `git add .storybook/aiux-mocks.mjs tests/unit package.json && git commit -m "Add instance-free mock router for Storybook"`

---

### Task 2: Storybook harness, Playwright smoke and hello-world stories

**Files:**
- Create: `.storybook/main.js`, `.storybook/aiux-vite.mjs`, `.storybook/install-aiux-mocks.js`, `.storybook/preview.js`, `.storybook/static/aiux/assets/core/aiel.js`
- Create: `playwright.config.mjs`, `tests/storybook/support/story.mjs`, `tests/storybook/all-stories.spec.mjs`, `tests/storybook/hello-world.spec.mjs`
- Create: `src/lux/widgets/hello-world/hello-world.stories.js`
- Modify: `package.json`, `pnpm-workspace.yaml`, `aiux.json`, `.gitignore`, `.nowpackignore`, `eslint.config.mjs`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
  - **Story contract.** Stories live in `src/lux/**/*.stories.js` (CSF3). Mocks are declared as `parameters.aiux.mocks: Mock[]` and built with `import {widgetMock, restMock} from '@playbook/mocks'`. `@playbook/mocks` is a Vite alias for `.storybook/aiux-mocks.mjs`.
  - **Story ids.** Title `Widgets/Hello World` and export `Default` give the id `widgets-hello-world--default`.
  - **Browser global** `window.__aiuxMocks: {setStoryMocks(mocks), widgetMock, restMock, readonly calls, readonly unmocked}`.
  - **Helpers in `tests/storybook/support/story.mjs`:**
    - `listStories(request) → Promise<Array<{id, title, name, tags}>>` returns `type === 'story'` entries from `/index.json`.
    - `openStory(page, id, {width?}) → Promise<{errors: string[]}>`:
      - registers `pageerror` collection, then opens `/iframe.html?id=<id>&viewMode=story`
      - waits for `body.sb-show-main` or `body.sb-show-errordisplay`, and fails if it gets the error display
      - awaits `updateComplete` of the first element child of `#storybook-root`, then waits for `networkidle`.
    - `unmocked(page) → Promise<string[]>`
    - `calls(page, pathPart?) → Promise<Array<{method, path, body}>>`
    - `setWidgetMock(page, tag, data, opts?) → Promise<void>` calls `window.__aiuxMocks.setStoryMocks([widgetMock(...)])` in the page.
  - **Scripts:** `storybook`, `storybook:build`, `test:stories`, `test`.

- [ ] **Step 1: Install dependencies.**
  - Run `pnpm view storybook@11 version` and `pnpm view @storybook/web-components-vite@11 peerDependencies` to get the Vite peer major.
  - Install: `pnpm add -D storybook@^11 @storybook/web-components-vite@^11 @storybook/addon-a11y@^11 vite@<peer major> @playwright/test@^1.66 @axe-core/playwright@^4`.
  - Leave `"@servicenow/aiux": "latest"` unchanged.
  - Set `esbuild: true` under `allowBuilds` in `pnpm-workspace.yaml`.
  - Run `pnpm exec playwright install chromium`.
  - Expected: install succeeds, and `pnpm-lock.yaml` still resolves `@servicenow/aiux` to the same version as before. If the install moved it, report the new version.
- [ ] **Step 2: Write the failing Playwright tests.**
  - `playwright.config.mjs`:
    - `testDir: 'tests/storybook'`, one `chromium` project, `use.baseURL: 'http://localhost:6006'`
    - `webServer: {command: 'pnpm run storybook --ci --no-open', url: 'http://localhost:6006/index.json', reuseExistingServer: !process.env.CI, timeout: 180_000}`.
  - `all-stories.spec.mjs` is one test, `every story renders without errors, unmocked calls or axe violations`. It asserts `stories.length > 0`. Then for each story it uses `test.step(story.id, …)`:
    - `openStory`, then expect `errors` to equal `[]`
    - `expect(await unmocked(page)).toEqual([])`
    - the root element has a non-empty `shadowRoot` or text
    - `new AxeBuilder({page}).include('#storybook-root').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()` gives `violations` equal to `[]`.
  - `hello-world.spec.mjs`:
    - `Default shows the mocked greeting at text-4xl`: story `widgets-hello-world--default` shows `getByText('Hello from a mock server script')`, and its computed `font-size` is `'36px'`.
    - `Fallback shows the built-in greeting when the server returns no greeting`: story `widgets-hello-world--fallback` shows `'Hello from AIUX!'`.
  - `hello-world.stories.js`:
    - `title: 'Widgets/Hello World'`, rendering `<x-2350307-dashboar-dashboard-boilerplate-hello-world>`
    - `Default` mocks `{greeting: 'Hello from a mock server script'}`; `Fallback` mocks `{}`.
  - Scripts:
    - `"storybook": "storybook dev -p 6006"`
    - `"storybook:build": "storybook build -o storybook-static"`
    - `"test:stories": "playwright test"`
    - `"test": "pnpm run test:unit && pnpm run test:stories"`
  - Run `pnpm run test:stories`. Expected: FAIL (Storybook has no config, so the web server never becomes ready).
- [ ] **Step 3: Implement `.storybook/aiux-vite.mjs`.**
  - `export function aiuxViteConfig({projectRoot}) → InlineConfig`. It contains:
    - a `pre` plugin serving the three stubs as virtual modules, with the exact export lists from finding 2
    - a transform that replaces `process.env.AIUX_VERSION` with `undefined`
    - `{...createSwcRollupPlugin(), enforce: 'pre'}`, resolved via `createRequire(projectRoot + '/package.json')`
    - `resolve.alias['@playbook/mocks']`
    - `optimizeDeps: {exclude: ['@servicenow/aiux'], include: ['@servicenow/aiux > @adobe/leonardo-contrast-colors', '@servicenow/aiux > sn-http-request', '@servicenow/aiux > sanitize-html']}`
    - a `configureServer` watcher on `src/lux/**/*.js` and `tailwind.app.css` that re-runs `generateAppTailwind` and then sends a full reload.
  - `export async function generateAppTailwind({projectRoot, outFile}) → Promise<string>`:
    - imports `buildAppTailwind` from `@servicenow/aiux/aiux-sdk/src/build-runtime-manifest/build-tailwind/build-app-tailwind.js`
    - calls it with `{projectRoot, fs, clientDir: <tmp dir under node_modules/.cache/aiux-storybook/client>}`
    - copies the returned file to `outFile`, or writes an empty file when it returns `null`
    - returns `outFile`.
  - **Never** use `define` for `process.env.*` (finding 3).
- [ ] **Step 4: Implement the Storybook wiring.**
  - `.storybook/main.js`:
    - `framework: '@storybook/web-components-vite'`, `stories: ['../src/lux/**/*.stories.js']`, `addons: ['@storybook/addon-a11y']`, `core: {disableTelemetry: true}`
    - `staticDirs`:
      - `{from: '../node_modules/@servicenow/aiux/components/core/src/styles', to: '/__aiux/styles'}`
      - `{from: '../node_modules/@servicenow/aiux/public/fonts', to: '/aiux/assets/core/fonts'}`
      - `{from: './.generated', to: '/__aiux/app'}`
      - `'./static'`
    - `viteFinal` awaits `generateAppTailwind({outFile: '.storybook/.generated/app-tailwind.css'})`, then returns `mergeConfig(config, aiuxViteConfig(...))`.
  - `.storybook/install-aiux-mocks.js`: `export function installAiuxMocks(router)`.
    - It registers a `registerFetchInterceptor` that returns `new Response(JSON.stringify(r.body), {status: r.status, headers: {'content-type': 'application/json'}})` when `router.handle` gives a result, else `requestFn(config)`.
    - It wraps `window.fetch` the same way. The input may be a `Request` or a string.
  - `.storybook/preview.js`:
    - First statements: `globalThis.__TAILWIND_CSS_URL__ = '/__aiux/styles/tailwindStyles.css'` and `globalThis.__APP_TAILWIND_CSS_URL__ = '/__aiux/app/app-tailwind.css'`.
    - Inject `<link rel="stylesheet" href="/__aiux/styles/fonts.css">` into `document.head`.
    - Create the router with `DEFAULT_MOCKS`, call `installAiuxMocks(router)` and set `window.__aiuxMocks`.
    - The default export has `loaders: [async ({parameters}) => { router.setStoryMocks(parameters.aiux?.mocks ?? []); return {}; }]` and `parameters: {layout: 'padded'}`.
  - The `aiel.js` stub contains `export {};`.
- [ ] **Step 5: Exclude generated and non-shipping files.**
  - `aiux.json#build.exclude`: add `"**/*.stories.js"`.
  - `.gitignore`: add `storybook-static/`, `test-results/`, `playwright-report/`, `.storybook/.generated/`.
  - `.nowpackignore`: add the same four, plus `tests/` and `.storybook/`.
  - `eslint.config.mjs`:
    - Add the same four to `ignores`.
    - Add an override for `['**/*.stories.js', '.storybook/**', 'tests/**']` that turns off `@servicenow/aiux-i18n/no-hardcoded-html-text` and `@servicenow/aiux-i18n/no-hardcoded-translatable-attrs`. Fixture text is not product copy.
- [ ] **Step 6: Run** `pnpm run test:stories`, then `pnpm run storybook:build`, `pnpm lint` and `pnpm build`.
  - Expected: smoke + 2 hello-world tests PASS. `storybook-static/` contains `__aiux/styles/tailwindStyles.css` and `__aiux/app/app-tailwind.css`. Lint is clean, and `dist/` contains no `*.stories*` file (`grep -r stories dist/ | wc -l` → `0`).
- [ ] **Step 7: Commit** all files listed above: `git commit -m "Add instance-free Storybook harness with Playwright smoke tests"`

---

### Task 3: Dummy `status-card` widget, with stories and tests

**Files:**
- Create: `src/lux/widgets/status-card/index.js`, `server-script.js`, `server-script.test.js`, `status-card.stories.js`
- Create: `tests/storybook/status-card.spec.mjs`

**Interfaces:**
- Consumes: the Task 1 builders and the Task 2 helpers and story contract.
- Produces: widget `x-2350307-dashboar-dashboard-boilerplate-status-card`.
  - Class `StatusCardWidget extends AIUXWidgetElement`, with `static fetchDataOnConnect = false`.
  - Decorators: `@name('Status Card') @description('Shows a record count with a status level.') @bestFor('Showing a single KPI with ok/warning/critical status.') @chatCompatible(false) @category('custom') @server('./server-script.js') @discoverable(true)`.
  - Public properties (attributes): `heading: String = ''`, `table: String = 'incident'`, `filter: String = 'active'`. `filter` is a key, not a query: the server maps it to a fixed encoded query (see below).
  - Security ruling (made during implementation): a client-supplied query string must never reach `addEncodedQuery`. A public `query` property would let the browser probe fields it cannot read, so the widget sends a filter key instead.
  - `async load(): Promise<void>`:
    - in-flight guarded, and called from `connectedCallback` only when `!isServer`
    - `const res = await this.server.get({})`
    - `res && typeof res.count === 'number' && LEVELS.includes(res.level)` → state `ready`
    - `res?.error === 'forbidden'` → state `forbidden`
    - otherwise → state `error`.
  - Event `status-card-refresh` (`bubbles`, `composed`) with `detail: {count, level}`. It fires only after a successful Refresh-button load.
  - Server script: `export default function server(data, options, _input)`.
    - Allowlist `['incident', 'problem', 'change_request']`. Defaults: `table` = `'incident'`, `filter` = `'active'`.
    - Server-side `FILTERS = {active: 'active=true', high_priority: 'active=true^priority=1'}`. An unknown `filter` sets `data.error = 'unsupported_filter'` and returns before any `GlideAggregate` is built. Client strings never reach `addEncodedQuery`.
    - A table outside the allowlist sets `data.error = 'unsupported_table'` and returns without constructing `GlideAggregate`.
    - Otherwise: `new GlideAggregate(table)`; if `!ga.canRead()`, set `data.error = 'forbidden'` and return.
    - Then `addEncodedQuery(FILTERS[filter])`, `addAggregate('COUNT')`, `query()`, and `data.count = ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0`.
    - `data.level` = `count >= 50` → `'critical'`, `count >= 10` → `'warning'`, else `'ok'`.

**Copy and rendering.** All strings go through `i18n.getMessage`. The root is `<section class="aiux-card aiux-card-border bg-base-100 min-w-[16rem] p-4">`. That arbitrary class deliberately exercises the app delta sheet.

| State | Renders |
|---|---|
| any | heading text, or `'Status'` when `heading` is empty, in an `<h3>` that wraps (`break-words`) |
| loading | `<p role="status">Loading status…</p>` |
| ready | count via `new Intl.NumberFormat().format(count)` in `text-4xl font-bold`. Badge `aiux-badge aiux-badge-soft aiux-badge-{success\|warning\|error}` with text `'OK'`/`'Warning'`/`'Critical'`. `<button class="aiux-btn aiux-btn-sm">Refresh</button>` |
| error | `<p role="alert">Could not load status.</p>` + `<button class="aiux-btn aiux-btn-sm">Retry</button>` |
| forbidden | `<p role="alert">You do not have access to this data.</p>` (no Retry) |

- [ ] **Step 1: Write the failing server-script tests** in `server-script.test.js` (`node:test`). A fake `globalThis.GlideAggregate` class records the table, query and aggregate calls; its count and `canRead` are configurable.
  - counts `0`, `9` give `'ok'`; `10`, `49` give `'warning'`; `50` gives `'critical'`
  - `ga.next()` false gives `count 0`
  - `options {}` gives table `'incident'` and filter `'active'`, mapped to `'active=true'`
  - `options.filter 'high_priority'` is mapped to `'active=true^priority=1'` and passed to `addEncodedQuery`
  - `options.filter 'priority=1'` gives `data.error === 'unsupported_filter'` and no `GlideAggregate` constructed
  - `options.table 'sys_user'` gives `data.error === 'unsupported_table'` and no `GlideAggregate` constructed
  - `canRead()` false gives `data.error === 'forbidden'` and `data.count` undefined.
- [ ] **Step 2: Run** `pnpm run test:unit`. Expected: the new tests FAIL (module not found).
- [ ] **Step 3: Implement** `server-script.js`. Run `pnpm run test:unit`. Expected: PASS.
- [ ] **Step 4: Write the stories.** In `status-card.stories.js`, `title: 'Widgets/Status Card'`; `render` binds the `heading`, `table` and `filter` args; default `heading: 'Open incidents'`. Stories and their mocks:

  | Story | Args | Mock |
  |---|---|---|
  | `Ok` | — | `widgetMock(TAG, {count:3, level:'ok'})` |
  | `Warning` | — | `widgetMock(TAG, {count:12, level:'warning'})` |
  | `Critical` | — | `widgetMock(TAG, {count:75, level:'critical'})` |
  | `LargeCount` | — | `widgetMock(TAG, {count:1234, level:'critical'})` |
  | `Loading` | — | `widgetMock(TAG, null, {pending:true})` |
  | `Error` | — | `widgetMock(TAG, null, {status:500})` |
  | `Forbidden` | — | `widgetMock(TAG, {error:'forbidden'})` |
  | `LongHeading` | `heading: 'Open incidents assigned to the network operations group in the EMEA region'` | same as `Ok` |
  | `DefaultHeading` | `heading: ''` | same as `Ok` |

  Write the failing `tests/storybook/status-card.spec.mjs`, one test per line:
  - `Ok shows count and OK success badge`: `'3'`, badge `'OK'` with class `aiux-badge-success`.
  - `Warning and Critical map to warning and error badges`
  - `LargeCount groups digits`: `'1,234'`, with Playwright's default `en-US` locale.
  - `Loading is announced`: `getByRole('status')` has text `'Loading status…'`.
  - `Error offers Retry that recovers`: `setWidgetMock(page, TAG, {count:5, level:'ok'})`, click `Retry`, then `'5'` is visible and `getByRole('alert')` has count 0.
  - `Forbidden shows access message without Retry`
  - `Refresh refetches and emits status-card-refresh`: add a listener that stores `event.detail` on `window`, `setWidgetMock(... {count:8, level:'ok'})`, click `Refresh`. Expect `'8'`, detail `{count:8, level:'ok'}`, and `calls(page, '/widget/')` length 1.
  - `Double Refresh sends one request`: `setWidgetMock(... {count:8, level:'ok'}, {delay:300})`, click `Refresh` twice without waiting, then await the `'8'` text. Widget calls length 1.
  - `Refresh is keyboard operable`: Tab until `Refresh` is focused, press `Enter`, expect a widget call.
  - `Server receives widget options`: `calls(page,'/widget/')[0].body.options` includes `{table:'incident', filter:'active'}`.
  - `LongHeading reflows at 320px`: `openStory(page, id, {width:320})`. In the shadow root, `section.scrollWidth <= section.clientWidth`.
  - `Platform and app Tailwind sheets apply`: badge computed `background-color` is not `'rgba(0, 0, 0, 0)'`, and section computed `min-width` is `'256px'`.

  Run `pnpm run test:stories`. Expected: the status-card tests FAIL (element not defined), and so does the smoke test.
- [ ] **Step 5: Implement** `index.js` per the Interfaces block, the copy table and the data-fetching pattern in `.claude/skills/aiux-build/references/widget/data-fetching.md` (in-flight guard, try/catch/finally). Run `pnpm run test:stories`. Expected: all specs PASS, smoke included. That gives axe coverage for all 9 stories.
- [ ] **Step 6: Run** `pnpm lint` and `pnpm build`. Expected: both clean, and `dist/` has no stories or test files.
- [ ] **Step 7: Commit** `git add src/lux/widgets/status-card tests/storybook/status-card.spec.mjs && git commit -m "Add status-card demo widget with stories and tests"`

---

### Task 4: Skill `aiux-storybook-testing`, validated on `feature-card`

**Files:**
- Create: `.claude/skills/aiux-storybook-testing/SKILL.md`, `.claude/skills/aiux-storybook-testing/references/harness-internals.md`
- Create (by the validation run): `src/lux/pages/home/components/feature-card.stories.js`, `tests/storybook/feature-card.spec.mjs`

**Interfaces:**
- Consumes: everything from Tasks 1–3. The skill documents those names verbatim.
- Produces: skill name `aiux-storybook-testing`. The postinstall copier only overwrites skill names that agent packs ship, so this directory survives `pnpm install`.

- [ ] **Step 1: Write `SKILL.md`.**
  - Frontmatter:
    - `name: aiux-storybook-testing`
    - `description: Use when creating or modifying any component, widget, or page component under src/lux, or when Storybook/Playwright tests fail — writes the co-located stories with mocked platform data, the Playwright spec, and server-script unit tests, and maintains the instance-free Storybook harness.`
  - Body sections:
    1. **When:** every new or modified component; this skill is required by AGENTS.md.
    2. **File layout:** the File Structure table, trimmed to the author-facing rows.
    3. **Story template**, using `status-card.stories.js` as the canonical example. It must include the required states: default, loading, empty/fallback, error, long text/320px, plus any permission state.
    4. **Mock API:** the Task 1 Interfaces block. Unmocked `/api/now` calls fail CI.
    5. **Playwright spec template**, using the `support/story.mjs` helpers.
    6. **Server-script unit test template**, with a Glide fake.
    7. **Commands:** `pnpm run storybook`, `pnpm run test:unit`, `pnpm run test:stories`, `pnpm test`.
    8. **Definition of Done checklist:** stories for every state, a spec per behaviour, smoke and axe green, lint/build green, nothing shipped.
    9. **Troubleshooting:** a pointer to `references/harness-internals.md`.
- [ ] **Step 2: Write `references/harness-internals.md`.**
  - Spike findings 1–8, each with its symptom (for example `isNode` crash → `define` was used), so an agent can match an error message to its cause.
  - The `@servicenow/aiux` upgrade procedure. The dependency is `latest`, so the resolved version changes whenever the lockfile is refreshed. After that, run `pnpm test`. If it fails, diff the new `resolve-hook.js` `SSR_STUB_SOURCE` and the CJS list against `.storybook/aiux-vite.mjs`.
- [ ] **Step 3: Validate the skill with a fresh agent.** Dispatch a subagent with only this prompt: "Read AGENTS.md and `.claude/skills/aiux-storybook-testing/SKILL.md`, then add Storybook stories and Playwright tests for `src/lux/pages/home/components/feature-card.js`. Do not modify the component." Expected:
  - it creates `feature-card.stories.js` (`title: 'Components/Feature Card'`) and `tests/storybook/feature-card.spec.mjs`
  - `pnpm test` and `pnpm lint` PASS
  - the files follow the skill's layout and helpers with no ad-hoc mocking.

  If it deviates or gets stuck, fix the wording in `SKILL.md` that misled it and re-run with a fresh subagent until it complies.
- [ ] **Step 4: Commit** `git add .claude/skills/aiux-storybook-testing src/lux/pages/home/components/feature-card.stories.js tests/storybook/feature-card.spec.mjs && git commit -m "Add aiux-storybook-testing skill, validated on feature-card"`

---

### Task 5: AGENTS.md rules and skill registration

**Files:**
- Modify: `AGENTS.md`, `.claude/CLAUDE.md`

- [ ] **Step 1: Edit `AGENTS.md`.**
  - In **Mandatory UI Edit Checklist**, add the bullet: `` `aiux-storybook-testing` for stories, Playwright specs, and server-script unit tests of every new or modified component ``.
  - Add this section after **Project Rules**, verbatim:

```markdown
## Component Playbook and Tests (required)

Every new or modified component, widget, or page component under `src/lux/` must ship in the same change with:

- **Stories** — a co-located `<name>.stories.js` (Storybook CSF3) covering at least: default, loading, empty or fallback, error, and long-text states, plus any permission-dependent state. Stories must declare every platform call they trigger in `parameters.aiux.mocks`; no story may depend on a ServiceNow instance.
- **Playwright spec** — `tests/storybook/<name>.spec.mjs` asserting the component's behavior through Storybook: rendered content per state, user interactions (mouse and keyboard), emitted events, and error recovery. The all-stories smoke test (renders, no page errors, no unmocked `/api/now` calls, no axe WCAG 2.2 AA violations) runs on every story automatically and must stay green.
- **Server-script unit tests** — a co-located `server-script.test.js` (`node:test`, Glide fakes) when the component has a `@server` script.

Use the `aiux-storybook-testing` skill to write and maintain these. A component change is not done until `pnpm test`, `pnpm lint`, and `pnpm build` pass. Do not delete or weaken an existing story or test to make a change pass.
```

  - In **Project Rules**, change `Run pnpm build and pnpm lint before deploy` to `` Run `pnpm build`, `pnpm lint`, and `pnpm test` before deploy ``.
  - In **Commands**, add `pnpm run storybook`, `pnpm run test:unit`, `pnpm run test:stories` and `pnpm test`.
  - In **Verification and Generated Files**, add: `` `storybook-static/`, `test-results/`, `playwright-report/`, and `.storybook/.generated/` are generated ``.
- [ ] **Step 2: Edit `.claude/CLAUDE.md`.** Add a skills-table row: `` | `aiux-storybook-testing` | **Every new or modified component** — stories with mocked data, Playwright specs, server-script unit tests, Storybook harness fixes | ``.
- [ ] **Step 3: Verify.** Run `grep -n "aiux-storybook-testing" AGENTS.md .claude/CLAUDE.md` (expected: at least 3 hits) and `pnpm test && pnpm lint` (expected: PASS).
- [ ] **Step 4: Commit** `git add AGENTS.md .claude/CLAUDE.md && git commit -m "Require stories and tests for every new or modified component"`

---

### Task 6: GitHub Actions CI that runs the Playwright suite

**Files:**
- Create: `.github/workflows/storybook-tests.yml`
- Modify: `AGENTS.md` (one line under **Commands**)

**Interfaces:**
- Consumes: the scripts `lint`, `test:unit` and `test:stories` from Tasks 1–2, and `playwright.config.mjs`. Its `webServer` starts Storybook, and `reuseExistingServer` is false when `CI` is set.
- Produces: workflow `Storybook tests` with one job, `storybook-tests`, which a PR's checks can depend on.

- [ ] **Step 1: Write the workflow** `.github/workflows/storybook-tests.yml`:
  - `name: Storybook tests`
  - `on: pull_request` (all branches) and `push` to `main`
  - `permissions: contents: read`
  - `concurrency: {group: storybook-tests-${{ github.ref }}, cancel-in-progress: true}`
  - Job `storybook-tests` on `ubuntu-latest`, `timeout-minutes: 30`. Steps:
    1. `actions/checkout@v4`
    2. `pnpm/action-setup@v4` with `version: 12.18.0`
    3. `actions/setup-node@v4` with `node-version-file: .nvmrc` and `cache: pnpm`
    4. `pnpm install --frozen-lockfile`
    5. `pnpm exec playwright install --with-deps chromium`
    6. `pnpm lint`
    7. `pnpm run test:unit`
    8. `pnpm run test:stories`
    9. `actions/upload-artifact@v4` with `if: ${{ !cancelled() }}`, `name: playwright-report`, `path: playwright-report/` and `retention-days: 14`.
  - `playwright.config.mjs` must use the reporter `[['list'], ['html', {open: 'never'}]]` so the artifact exists. Add it if Task 2 did not.
- [ ] **Step 2: Verify locally.**
  - Run `node -e "require('yaml')" 2>/dev/null || pnpm dlx yaml-lint .github/workflows/storybook-tests.yml`, or use any YAML parser available, to confirm the file parses.
  - Run `CI=1 pnpm run test:stories`. Expected: PASS with a fresh Storybook server, and `playwright-report/index.html` exists.
- [ ] **Step 3: Edit `AGENTS.md`.** Under **Commands**, add: `CI: .github/workflows/storybook-tests.yml runs lint, unit tests, and the Playwright Storybook suite on every pull request.`
- [ ] **Step 4: Commit** `git add .github/workflows/storybook-tests.yml playwright.config.mjs AGENTS.md && git commit -m "Run Storybook Playwright suite in GitHub Actions"`
- [ ] **Step 5: Check the workflow on GitHub (controller).** After the PR is opened, `gh pr checks <PR> --watch` must show `storybook-tests` passing. If it fails, run `gh run view --log-failed`, fix and push.
