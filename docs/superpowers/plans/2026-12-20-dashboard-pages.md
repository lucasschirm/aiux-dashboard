# Dashboard Boilerplate Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task, coordinated by the `task-orchestrator` agent. Steps use checkbox (`- [ ]`) syntax for tracking. Developers run on **Haiku**, reviewers on **Sonnet**, the pull-request reviewer on **Opus** (see *Execution process*).

**Goal:** Build the eight design pages (Overview, Analytics, Leaderboard, Feed, Records, Record detail, Admin, Logs) as thin route pages that read their state from the URL, load mock data through a service, map it to their template's `data` and handle the template's events — no layout or UI markup of their own.

**Architecture:** Each route is four small files: a mock **service** (`src/lux/data/`) that answers queries asynchronously from a seeded in-memory dataset, a pure **view model** that maps a service result plus URL state to the template's `data`, a **messages** module holding the page's translatable strings, and the **page** (`page.js`) that applies the shared `DashboardPage` mixin (`extends DashboardPage(AIUXElement)`; the build only routes pages that visibly extend `AIUXElement`): URL ⇄ state, load, render `<template .data>`, events. Services and view models have no AIUX imports, so `node:test` covers them; pages are rendered in Storybook (`Pages/<Name>`) through their real loader, so the existing smoke, axe and visual suites cover every page at four widths in both themes.

**Tech Stack:** Lit 3 + `@servicenow/aiux` (AIUXElement, `navigate` from `aiux-client`, `aiux-nav-layout`), the component library in `src/lux/components/templates`, Storybook 11, Playwright 1.66, `node:test`.

**Spec:** `docs/design/canvas/Artboard-7nry.dc.html` (brief: page map, nav groups, **routes & URL state table**, breakpoints, "Data: static mock only"), the page boards `docs/design/canvas/<Page>{,Tablet,Mobile}.dc.html`, the template contracts (JSDoc at the top of each `src/lux/components/templates/<name>/<name>.js` and the README *Templates* table), and the fixtures `src/lux/components/fixtures/<page>.js` (template-shaped sample data the view models must reproduce). Rules: `AGENTS.md`, `docs/components/conventions.md`, the `aiux-build` skill (`references/app/pages-cookbook.md`, `navigation-patterns.md`, `foundation/loader-and-context.md`).

## Global Constraints

- Data is static mock only: no ServiceNow tables, no REST/GraphQL, no `aiuxFetch`, no server scripts. Every service is `async` so a real backend can replace it without touching pages.
- A page renders exactly one template element and nothing else: no markup, classes or styles beyond `:host {display: contents}` (pages inside `aiux-nav-layout` must use `display: contents`).
- Tag: `x-2350307-dashboar-dashboard-boilerplate-<route>-page` (e.g. `…-logs-page`, `…-record-detail-page`). Pages call `setDocumentTitle(...)` in `firstUpdated()` (WCAG 2.4.2) and are `@global(false)`.
- URL state follows the brief's routes table exactly: what changes *which data loads* is in the URL; presentation choices (density, columns, sort where listed as local) are not. Params are lower-case: `range`, `users`, `tab`, `quick`, `widget`, `source`, `user`, `q`, `agent`, `state`, `days`, `page`, `view`, `turn`, `node`, `query`, `level`, `sort`.
- Filter/search changes push a history entry; typing in a search box (`q` from a `search` event) and view/node selection on record detail replace it. Any filter change resets `page` to 1.
- Translatable text lives only in `src/lux/pages/<route>/messages.js` as `i18n.getMessage('<literal>', [params])`; view models receive the messages object. Mock record content (names, log messages) is data and is not translated.
- Raw numbers and ISO dates go to templates unformatted (templates format them). Mock timestamps derive from `MOCK_NOW = '2026-12-18T06:41:22Z'`, never `Date.now()`, so SSR, client and tests agree.
- Loaders run on the server too: services, view models and `url-state.js` must not touch `window`, `document`, `localStorage` or timers at import or in the loader. Per-viewer preferences (density) are read in `connectedCallback` behind `isServer`, wrapped in `try/catch`.
- Links passed in data are app paths prefixed with `ctx.basePath` (`${basePath}/records/${id}`), never relative.
- No new npm dependencies. Do not change a component's existing behaviour; contract additions are limited to Task 3. Never weaken an existing test.
- Never commit `tmp/`, `.claude/settings.local.json`, `visual-results/`, `test-results/`, `playwright-report/` or `debug-storybook.log`.

## Decisions

| Topic | Decision |
|---|---|
| Branch / PR | New branch `lucasschirm-app/pages` from `lucasschirm-app/Design`; PR base is `lucasschirm-app/Design` while PR #2 is open, retargeted to `main` after it merges. |
| Landing and scaffold | `aiux.json` `landing` → `/overview`. `pages/home/page.js` becomes a redirect to `/overview` (keeps old links working); `pages/home/components/feature-card*` and its spec are deleted. `pages/incidents/` and its nav item are deleted. Widgets `hello-world` and `status-card` stay untouched. |
| Navigation | `aiux-nav-layout` items accept only `icon/title/action/active/divider` (no group headings, no badges). The design's groups become dividers: Overview │ Analytics, Leaderboard, Feed │ Records │ Manage (`/admin`), Logs. Badges (Preview, Live, 12) are dropped and listed as a known gap in the PR. Active item: longest `action.path` that prefixes `ctx.pagePath`, so `/records/abc` highlights Records. |
| Record detail route | `pages/records/[id]/page.js` → `/records/:id`, `ctx.params.id`. |
| Loading after an event | The page does not depend on the router re-running its loader: it sets the new state, pushes the URL with `navigate(..., {shallow: true})`, and reloads through the service itself. While a reload runs the previous data stays on screen unchanged (templates replace rows when a section is not `ready`, which would flash); only the first load of a page uses the templates' loading states. Back/forward re-run the loader (router `popstate` → full navigation, Task 0); the page adopts the new `loaderData`. |
| Out-of-order responses | Every reload goes through `createLatest()`; only the newest request may set data. |
| Mock datasets | Seeded generators (`createRandom(seed)`, mulberry32) produce realistic volumes: 1,642 logs, 240 conversations, 64 widgets, 3 admin entities × 40 rows. Names, modules and messages are drawn from the fixtures' vocabularies. Fixtures stay as they are for component stories. |
| Mutations | Admin save/delete and the record-detail score mutate an in-memory store for the session (module-level, reset by `resetMockStore()` for tests). Saved views (Records) do the same. |
| Admin `query` param | Conditions serialise as `field:operator:value` joined by `;` with each part `encodeURIComponent`-ed; parsing drops any condition whose field or operator is not in that entity's allowlist. |
| Leaderboard source | `source` is in the URL (it changes which data loads), in addition to the brief's `range`, `quick`, `widget`. |
| Runtime floor | `pnpm run build` rejects component features no production zone serves yet. The execution graph uses node-map's `node-component-tag` (served) instead of per-node `component` + `allowedComponentTags`; the confirm dialog drops `dialog-role="alertdialog"` (no served equivalent) and is a plain dialog until the floor serves it — a known deviation from the Admin board. |
| Density preference | Records density is a per-viewer convenience in `localStorage` key `dbp.records.density` (try/catch, falls back to `table`). |

## Review Focus

1. **Hand-edited or stale URLs** — unknown enum values, `page=0`, `page=999`, `page=abc`, an unknown record id, an admin condition on a non-allowlisted field: the page must render the nearest valid state (defaults, clamped page, a not-found state for the record), never throw or show `NaN`. Pinned by `url-state.test.js` (Task 1), each page's `InvalidUrl` story and spec test, and the record-detail `NotFound` story (Task 9).
2. **Out-of-order responses** — typing fast in Logs search or Records filters fires overlapping loads; the newest must win. Pinned by `latest.test.js` (Task 1) and the Logs spec test "a slower earlier search never overwrites a newer one" (Task 4).
3. **Deep links and Back** — opening any URL from the routes table renders that state on first paint, and Back after a filter change restores the previous one. Deep links are pinned by every page's `DeepLinked` story test; Back by the Task 0 routing spike and the real-app smoke test (Task 12).
4. **Every admin save is answered** — success, validation error (empty required field, duplicate name) and delete of the last row on the last page must each set `editor.saveStatus` with the same `saveId` and leave a valid page. Pinned by `admin-service.test.js` and the Admin spec (Task 10).
5. **Filters that empty the result** — no matches must show the template's empty state with its clear-filters action, which restores results and resets `page` to 1. Pinned by each list page's `Empty` story and spec test (Logs, Records, Admin, Leaderboard).

---

## Execution process

Same roles and loop as the component library plan (`docs/superpowers/plans/2026-12-19-dashboard-component-library.md`, *Execution process*), with the agents generalised in Task 2:

| Role | Agent | Model |
|---|---|---|
| Orchestrator | `task-orchestrator` | session model |
| Developer | `component-developer` (scope widened to pages and data) | Haiku |
| Reviewer | `component-reviewer` (scope widened) | Sonnet |
| PR reviewer | `pr-reviewer` | Opus |

Loop per task: developer → reviewer until `CLEAN` → orchestrator re-runs the gates itself → commit. Waves: **A** Tasks 0–3 in order; **B** Tasks 4–7 in parallel; **C** Tasks 8–11 in parallel; **D** Tasks 12–13. One shared Storybook per wave on port 6006 (`pnpm exec storybook dev -p 6006 --ci`); agents run Playwright with `PW_REUSE_STORYBOOK=1 --workers=2 --output=<scratch dir>` and keep each command under ~170 s.

Per-page gate (`<route>` e.g. `logs`, `<domain>` e.g. `logs`):

```bash
pnpm exec eslint src/lux/pages/<route> src/lux/data tests/storybook/<route>-page.spec.mjs
node --test "src/lux/pages/<route>/**/*.test.js" "src/lux/data/<domain>*.test.js"
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/<route>-page.spec.mjs --workers=2
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/all-stories.spec.mjs -g "pages-<route>--" --workers=2
PW_REUSE_STORYBOOK=1 pnpm exec playwright test -c playwright.visual.config.mjs -g "pages-<route>--" --workers=2
```

Expected: eslint exit 0; `ℹ fail 0`; Playwright `0 failed`. Full gate before each wave commit: `pnpm lint && pnpm run test:unit && pnpm run test:stories && pnpm run test:visual`.

---

### Task 0: Spikes — page stories and routing

Two questions decide details of Task 1. Answer them before writing shared code; record the answers in `docs/pages/conventions.md` (created here, completed in Task 2).

**Files:**
- Create: `src/lux/pages/logs/spike.stories.js` (deleted at the end of the task), `docs/pages/conventions.md`
- Modify (only if needed by Spike A): `.storybook/preview.js`, `.storybook/story-helpers.mjs`

- [ ] **Step 1 — Spike A (Storybook):** in a throwaway story, define a minimal `AIUXElement` page whose `static async loader(ctx)` returns `{n: ctx.query.n}` and renders it; in the story's `loaders`, call `Page.loader({query: {n: '1'}, params: {}, basePath: '/aiux/dashboard-boilerplate', pagePath: '/logs'})` and set the result as the element's `loaderData` property in `render`. Record: does assigning `loaderData` render? What does `navigate('/logs', {shallow: true, query: {n: '2'}})` from `@servicenow/aiux/aiux-client` do in the Storybook iframe (throws, no-op, or `history.pushState`)?
- [ ] **Step 2 — harness for navigations:** if `navigate` throws or changes the iframe URL, add to `.storybook/preview.js` a stub router installed before stories that records every call into `window.__aiuxMocks.navigations` (`{path, query, shallow, replace}`) and does not change the iframe URL. If it is a harmless `pushState`, record calls by wrapping `history.pushState/replaceState` the same way. Either way the helper `navigations(page)` (Task 1) reads `window.__aiuxMocks.navigations`.
- [ ] **Step 3 — Spike B (real app, best effort):** run `pnpm run dev` (port 8029) and open `http://localhost:8029/aiux/dashboard-boilerplate/home` with Playwright. If the app loads: with a throwaway page, check (a) a non-shallow `navigate` with a new query re-runs the loader, (b) a shallow one does not, (c) Back after a shallow push fires `popstate` and/or re-runs the loader, (d) `pnpm run build` accepts `pages/records/page.js` next to `pages/records/[id]/page.js`. If the app does not load (the instance's `/sncapps/aix/assets/*` 404s seen earlier), record that and use the defaults: shallow push + `popstate` listener; (d) is still checked with `pnpm run build`.
- [ ] **Step 4:** delete the spike files, keep the harness change from Step 2, and write the four answers to `docs/pages/conventions.md` under *Routing facts*.
- [ ] **Step 5: Commit** `git add .storybook docs/pages && git commit -m "Record page story and routing facts for the pages build"`

### Task 1: Shared page infrastructure

**Files:**
- Create: `src/lux/utils/document-title.js`, `src/lux/pages/shared/url-state.js` (+ `url-state.test.js`), `src/lux/pages/shared/latest.js` (+ `latest.test.js`), `src/lux/pages/shared/dashboard-page.js`, `src/lux/data/mock/random.js` (+ `random.test.js`), `src/lux/data/mock/now.js`, `src/lux/data/mock/latency.js` (+ `latency.test.js`), `src/lux/data/mock/store.js` (`resetMockStore()`, `registerStore(reset)`), `src/lux/data/query.js` (+ `query.test.js`), `src/lux/data/range.js` (+ `range.test.js`), `tests/storybook/support/pages.mjs`
- Modify: `.storybook/story-helpers.mjs` (add `pageStory`)

**Interfaces (produces):**
- `setDocumentTitle(title: string): void` — sets `document.title = title`; no-op when `typeof document === 'undefined'`.
- `UrlSchema = Record<string, {type: 'string'|'int'|'enum'|'bool'|'list', default: any, values?: string[], min?: number, max?: number}>`
- `readUrlState(query: Record<string,string>|undefined, schema: UrlSchema): object` — every schema key present; invalid or out-of-range values → `default` (`int` clamps to `min`/`max`, `list` = comma-separated, drops entries not in `values`).
- `toUrlQuery(state: object, schema: UrlSchema): Record<string,string>` — omits keys equal to their default; inverse of `readUrlState` for valid states.
- `createLatest(): <T>(promise: Promise<T>) => Promise<{current: boolean, value: T}>` — `current` is false when a later call started before this one settled.
- `DashboardPage = (Base) => class extends Base` (mixin; pages are `class XPage extends DashboardPage(AIUXElement)`, conventions.md routing fact 6) — page contract: `static urlSchema: UrlSchema`, `static async loadResult(state, ctx): Promise<object>`, `static title(): string`, and its own `render()` that passes `to<Name>Data(this.result, this.state, messages(), {basePath, loading, error})` to its template. Provides: `static async loader(ctx)` → `{state, result, error, params, basePath, pagePath}` (a rejected `loadResult` gives `result: null, error: true`); reactive `this.state`, `this.result`, `this.loadError`, `this.loading`, `this.params`, `this.basePath`, `this.pagePath`; `setUrlState(patch, {replace = false} = {})` → merges, resets `page` to 1 when a non-`page` key changes and the schema has `page`, navigates shallowly, reloads through `createLatest`; `reload()` (same state, no navigation); `willUpdate` adopts `state`/`result` from `loaderData` whenever its identity changes (Back/forward re-run the loader, Task 0); no own `popstate` listener; `firstUpdated` → `setDocumentTitle(this.constructor.title())`.
- `createRandom(seed: number): {next(): number, int(min: number, max: number): number, pick<T>(items: T[]): T}` (mulberry32; same seed → same sequence).
- `MOCK_NOW = '2026-12-18T06:41:22Z'`; `minutesBefore(minutes: number): string` (ISO).
- `mockLatency(): Promise<void>` (every service awaits it once per call) and `setMockLatency(sequence: number[]): void` — test hook in `src/lux/data/mock/latency.js`: call *n* waits `sequence[n]` ms (0 once the sequence is used up; default `[]`). Stories set it in their loader; `resetMockStore()` also resets it.
- `paginate<T>(rows: T[], page: number, pageSize: number): {rows: T[], page: number, pageCount: number, total: number}` — clamps `page` into `1..max(1, pageCount)`.
- `sortRows<T>(rows: T[], key: string, dir: 'asc'|'desc'): T[]` — stable, does not mutate, `null` last.
- `matchesText(row: object, keys: string[], query: string): boolean` — case-insensitive, trims, empty query matches.
- `RANGE_TOKENS` (the `dynamicTimeRange` tokens the packaged `aiux-date-range-picker` emits — read its reference; fixtures use `last-28` and `28d`, normalise both), `rangeToParam({start, end, dynamicTimeRange}): string` (token, or `YYYY-MM-DD..YYYY-MM-DD`), `rangeFromParam(param: string, now = MOCK_NOW): {start, end, dynamicTimeRange}` (invalid → last 28 days).
- `pageStory(Page, {query = {}, params = {}, pagePath}): {loaders, render}` for CSF stories (basePath `/aiux/dashboard-boilerplate`; `pagePath` is the app-relative route, e.g. `/logs`, `/records/c-1`).
- `registerStore(reset: () => void): void` — services register their in-memory state so `resetMockStore()` resets it.
- Playwright helpers: `navigations(page): Promise<{path, query, shallow, replace}[]>`, `templateData(page, tag): Promise<object>` (reads the template element's `data`).

- [ ] **Step 1: Write the failing unit tests** — `url-state.test.js`: `readUrlState({page: 'abc'}, {page: {type: 'int', default: 1, min: 1}})` → `{page: 1}`; `{page: '0'}` → 1; `{level: 'Fatal'}` with `values: ['Debug','Information','Warning','Error']` and default `null` → `null`; list `'a,zz,b'` with values `['a','b']` → `['a','b']`; `toUrlQuery({page: 1, level: 'Error'}, schema)` → `{level: 'Error'}`; round-trip property over three valid states. `latest.test.js`: two calls where the first resolves after the second → first `{current: false}`, second `{current: true}`. `random.test.js`: same seed → same first 5 values; `int(1, 3)` always in range over 1,000 draws. `query.test.js`: `paginate(rows(10), 9, 4)` → `{page: 3, pageCount: 3, rows.length: 2, total: 10}`; `paginate([], 2, 4)` → `{page: 1, pageCount: 1, rows: [], total: 0}`; `sortRows` stability and null-last; `matchesText` trim/case. `range.test.js`: both token spellings round-trip; `rangeFromParam('2026-13-40..x')` → last 28 days ending `MOCK_NOW`.
- [ ] **Step 2:** `node --test "src/lux/pages/shared/*.test.js" "src/lux/data/**/*.test.js"` → FAIL (modules missing).
- [ ] **Step 3:** implement the modules with the signatures above; `DashboardPage` and `pageStory` as specified.
- [ ] **Step 4:** same command → `ℹ fail 0`; `pnpm exec eslint src/lux/pages/shared src/lux/data src/lux/utils .storybook tests/storybook/support` → exit 0.
- [ ] **Step 5: Commit** `git commit -m "Add the shared page base, URL state, mock data and page story helpers"`

### Task 2: Shell, routes, conventions and agents

**Files:**
- Modify: `src/lux/application.js`, `aiux.json` (`landing`), `src/lux/pages/home/page.js` (redirect), `AGENTS.md` (Pages section), `README.md` (Pages table), `.claude/agents/component-developer.md`, `.claude/agents/component-reviewer.md`, `.claude/agents/task-orchestrator.md`, `.claude/agents/pr-reviewer.md`, `docs/pages/conventions.md`
- Delete: `src/lux/pages/incidents/`, `src/lux/pages/home/components/`, `tests/storybook/feature-card.spec.mjs` (and any visual baseline for `components-feature-card--*`)
- Test: `src/lux/navigation.test.js`

**Interfaces (produces):** `src/lux/navigation.js` exporting `NAV_ITEMS(t): Item[]` (pure; `t` = messages for titles) and `withActive(items, pagePath): Item[]` (longest-prefix match); `application.js` imports both.

- [ ] **Step 1: Failing test** `navigation.test.js`: `withActive(items, '/records/c-17')` marks only Records; `'/overview'` marks only Overview; `'/unknown'` marks none; items order and dividers = Overview, divider, Analytics, Leaderboard, Feed, divider, Records, divider, Manage, Logs; Manage's path is `/admin`.
- [ ] **Step 2:** run `node --test src/lux/navigation.test.js` → FAIL.
- [ ] **Step 3:** implement `navigation.js`; `application.js` keeps its current shape (`appTitle`, `unifiedExperience`, logos) and uses `withActive(NAV_ITEMS(...), ctx.pagePath ?? activeRoute)`; icons from the packaged icon set closest to the brief (grid, chart, trophy, sparkles, list, sliders, document) — check names exist in `aiux-directive-icon`. `home/page.js` calls `navigate('/overview', {replace: true})` in `firstUpdated` and renders nothing. `landing: "/overview"`.
- [ ] **Step 4:** `docs/pages/conventions.md` — the page file set (service, view model, messages, page, stories, spec), the `DashboardPage` contract, URL rules from *Global Constraints*, story set per page, gate commands. Widen agent scopes: developer/reviewer descriptions and *Read first* add `src/lux/pages`, `src/lux/data` and `docs/pages/conventions.md`; the orchestrator's default plan becomes this file for page work.
- [ ] **Step 5:** `node --test src/lux/navigation.test.js && pnpm lint && pnpm run build` → pass. **Commit** `git commit -m "Point the shell at the design pages and widen the agents to page work"`

### Task 3: Template contract additions

The leaderboard keeps its drawer row and quick filter internally, but the brief puts both in the URL. Two events and one seed are missing; nothing else changes.

**Files:** Modify `src/lux/components/templates/leaderboard-template/leaderboard-template.js`, its stories, `tests/storybook/leaderboard-template.spec.mjs`, README Templates row.

**Interfaces (produces):** `dbp-leaderboard:detail-change {id: string|null}` (on row select and on drawer close); `dbp-leaderboard:quick-filter-change {value: string}`; `data.initial.quickFilter` seeds the quick filter on first render like `initial.selectedId`.

- [ ] **Step 1: Failing spec tests:** "Selecting a row emits detail-change with its id"; "Closing the drawer emits detail-change with null"; "Choosing a quick filter emits quick-filter-change"; "initial.quickFilter starts with that filter pressed".
- [ ] **Step 2:** run them → FAIL. **Step 3:** emit the events beside the existing internal state updates. **Step 4:** leaderboard spec, smoke and visual for `components-templates-leaderboard-template--` → pass.
- [ ] **Step 5: Commit** `git commit -m "Let the leaderboard report its drawer row and quick filter"`

### Task 3b: Page values replace local choices

Found while briefing wave B: four templates keep a URL-bound value as their own state once the user changes it, so a later value from the page (Back/forward re-runs the loader) is ignored. The records template already has the right rule ("a new value from the page replaces the local choice"); apply it to the others.

**Files:** Modify the template, stories (only if a story is needed) and spec of `analytics-template` (`activeTab`), `record-detail-template` (`view`, selected node from `selectedId` / `trace.selectedId`), `admin-template` (the tab it reads from data on first render), `leaderboard-template` (`initial.selectedId`, `initial.quickFilter`); README rows and JSDoc.

**Rule:** in `willUpdate`, when `data` changes and the page's value differs from the page's value in the previous `data`, the local choice is replaced by it (and dependent state is reset as a user change would, without emitting events). The same value re-sent on a reload leaves the local choice alone. Leaderboard keeps `initial` as the key name; its JSDoc changes from "first render only" to this rule.

- [ ] **Step 1: Failing spec tests per template:** "A new <value> from the page replaces the user's choice" and "Re-sending the same <value> keeps the user's choice". **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** each template's spec, smoke and visual → pass. **Step 5: Commit** `git commit -m "Let a new page value replace a template's local choice"`

### Task 3c: Template gaps found by the pages

Approved fixes to committed components, each reviewed like a component task.

- **A (Feed, Overview):** feed-template `previewNotice` for an unknown preview user; feed-card formats an ISO `due` with a new shared `'date-short'` format; overview-template spans an odd last summary card at tablet; trend-chart wraps its strip label.
- **B (Record detail, Records, Leaderboard):** record-detail-template gets a lookup-error state, a heading for section states (not found), a score-save error state and a data path for the graph turn filter (`turn` in the URL); filter-form resets its draft only when `applied`/`fields` change by value; leaderboard-template's empty table offers a clear-filters action and its period meta follows the range instead of a hardcoded "previous 30 days". The pages drop their workarounds.

---

### Page tasks (4–11) — common shape

Every page task creates these files and follows these steps; the per-page sections below give only the specifics.

**Files:** `src/lux/data/<domain>-mock.js` (dataset), `src/lux/data/<domain>-service.js` (+ `.test.js`), `src/lux/pages/<route>/messages.js`, `src/lux/pages/<route>/view-model.js` (+ `.test.js`), `src/lux/pages/<route>/page.js`, `src/lux/pages/<route>/<route>-page.stories.js` (title `Pages/<Name>` → ids `pages-<route>--<story>`), `tests/storybook/<route>-page.spec.mjs`.

**Common stories:** `Default` (no query), `DeepLinked` (the query given per page), `Empty` (a query with no matches), `InvalidUrl` (`page=abc` plus one bad value per enum key). Each uses `pageStory(Page, {query, params})`; no `aiux.mocks` other than `[]`.

**Common spec tests** (plus the per-page ones):
- `Default renders the template with the default state and sets the document title` — template element visible; `document.title` starts with the page title.
- `DeepLinked restores the URL state on first paint` — assert the per-page visible evidence.
- `InvalidUrl falls back to defaults without errors` — `openStory` returns `errors: []`; template data equals `Default`'s.
- `Empty shows the empty state and clearing filters restores results with page 1`.
- One test per URL-bound event: dispatch the user action in the template, then assert `navigations(page)` ends with the expected `{query, replace}` and the template data reflects it.

**Common steps:**
- [ ] **Step 1:** service and view-model tests (listed per page) → run `node --test …` → FAIL.
- [ ] **Step 2:** implement the dataset, service, messages and view model; the view model's output for the service result behind the fixture's scenario must match the fixture's *shape* (same keys and types; values come from the mock).
- [ ] **Step 3:** node tests → pass.
- [ ] **Step 4:** write the page, stories and spec; run the per-page gate → all pass. Compare the `Default` screenshots at 1440/834/390 with the desktop, tablet and mobile boards.
- [ ] **Step 5: Commit** `git commit -m "Add the <Name> page"`

### Task 4: Logs — `/logs` (wave B)

- **URL schema:** `level` enum `Debug|Information|Warning|Error` default `null`; `q` string `''`; `sort` string `created:desc` (keys `created|level|module`; dir `asc|desc`); `page` int ≥ 1.
- **Service:** `queryLogs({level, q, sort, page, pageSize = 100}) → Promise<{rows, total, page, pageCount, levelCounts: Record<level, number>, telemetry: {meanMs, slowest: {name, meanMs}}}>`; 1,642 rows; `q` matches `message|module|method`; `levelCounts` ignore `level` but honour `q`.
- **Events:** `level-change` → `setUrlState({level})`; `search` → `setUrlState({q}, {replace: true})`; `sort-change` → `setUrlState({sort: key:dir})`; `page-change` → `setUrlState({page})`; `refresh` → `reload()`.
- **DeepLinked:** `?level=Error&q=timeout&page=1` → Error card pressed, search box `timeout`, every row's message highlights `timeout`.
- **Tests:** service — level filter count equals `levelCounts.Error`; `page=999` clamps; sort by `created asc` is ascending. View model — `table.total`, `table.pageCount`, `levels.items[].count` from the result; `query` echoed. Spec extra — "a slower earlier search never overwrites a newer one" (a `RaceSearch` story calls `setMockLatency([400, 0])`; the spec searches `timeout`, then `retry` immediately, and asserts the rows and the box show `retry` after 600 ms).

### Task 5: Overview — `/overview` (wave B)

- **URL schema:** `range` (via `rangeToParam/rangeFromParam`) default last 28 days; `users` enum from the fixture's users filter values, default `all`. Compare toggle and chart series are local page state (not in URL).
- **Service:** `loadOverview({range, users, compare}) → Promise<{kpis, trend, health, summaries, attention, recent, freshness}>` with values scaled by range length and cohort.
- **Events:** `filter-change` → `range`/`users` into the URL, `compare` into local state then `reload()`; `refresh` → `reload()`.
- **Links:** every KPI and summary card links to the list that explains it (brief principle "Summary → detail"): errors → `/logs?level=Error`, conversations → `/records`, widgets → `/leaderboard`.
- **DeepLinked:** `?range=last-7&users=internal` → picker shows 7 days, users select Internal.
- **Tests:** service deterministic for equal inputs; `compare` adds previous-period series. View model — four KPIs, hrefs prefixed with basePath, freshness caption present.

### Task 6: Feed — `/feed` (wave B)

- **URL schema:** `user` string default `''` (own feed); unknown user → own feed plus the template's notice.
- **Service:** `loadFeed({user}) → Promise<{intent, preview, directory, recentUsers, feed, ranking, guide}>`; 30 users, 6 ranked cards per user.
- **Events:** `preview-change {user}` → `setUrlState({user: user ?? ''})`.
- **DeepLinked:** `?user=onecx_user018` → preview banner for that user, Back to my feed visible.
- **Tests:** service ranking stable per user; unknown user flagged. Spec extra — "Back to my feed clears the user param".

### Task 7: Analytics — `/analytics` (wave B)

- **URL schema:** `tab` enum `overview|agents|tools|conversations|quality` default `overview`; `range`; `users` enum `all|internal|external|unknown` default `all`. Topic, toolbar search and sort stay in the template.
- **Service:** `loadAnalytics({tab, range, users}) → Promise<{overview, agents, tools}>` (loads only the active tab's section; others stay as previous result).
- **Events:** `tab-change` → `setUrlState({tab}, {replace: true})`; `filter-change` → URL; `refresh` → `reload()`; `empty-action` → `setUrlState({range: last 28 days, users: 'all'})`.
- **DeepLinked:** `?tab=agents&users=external` → Agents tab selected, users select External.
- **Tests:** service returns an empty overview for a range with no data (drives the empty-action path); view model maps `activeTab`.

### Task 8: Leaderboard — `/leaderboard` (wave C, needs Task 3)

- **URL schema:** `range`; `source` enum from the source switch values; `quick` enum from the quick filter values (`all|healthy|under|ignored|rejected|dormant|hidden|low`) default `all`; `widget` string default `''`. Sort and columns stay local.
- **Service:** `loadLeaderboard({range, source, filters}) → Promise<{kpis, funnel, changes, rows, details}>`; 64 widgets.
- **Events:** `source-change`, `filter-change` → URL; `quick-filter-change` → `setUrlState({quick}, {replace: true})`; `detail-change` → `setUrlState({widget: id ?? ''}, {replace: true})`; `initial = {selectedId: state.widget || null, quickFilter: state.quick}`. Unknown `widget` → drawer closed.
- **DeepLinked:** `?quick=under&widget=<id of an under-performing widget>` → chip pressed and drawer open on that widget.
- **Tests:** service details exist for every row id; edit link in details points to `${basePath}/admin?tab=widgets&query=…`.

### Task 9: Records — `/records` and Record detail — `/records/:id` (wave C)

One task: both pages share the conversations dataset and service, and the list links into the detail.

- **Records URL schema:** `q`, `user`, `agent`, `state`, `days` (the filter fields of the records fixture; enums from their options), `view` string, `page` int ≥ 1, `size` enum `25|50|100` default 25.
- **Service:** `queryConversations({filters, page, pageSize}) → Promise<{rows, total, page, pageCount}>`, `countConversations(filters) → Promise<number>`, `listViews()`, `saveView(name, values)`, `getConversation(id) → Promise<Conversation|null>`, `saveScore(id, nodeId, score) → Promise<{ok: true}>`; 240 conversations.
- **Records events:** `apply` → URL (clears `view`); `view-select` → that view's values + `view` into URL; `view-save` → `saveView(messages.viewName(n))` then `reload()`; `page-change` → `page`, `size`; `draft-change` → `countConversations(draft)` through `createLatest` → `resultCount`; `density-change` → `localStorage`. Row and card hrefs → `${basePath}/records/${id}`.
- **Detail URL schema:** `view` enum `turns|tree|waterfall|graph` default `turns`; `turn` string; `node` string. Events: `view-change`, `node-select` → `replace`; `lookup {value}` → `navigate('/records/<value>')` if found, else the template's not-found message; `score-save` → `saveScore`, then the template's saved state.
- **Stories:** list — common four; detail — `Default` (`params: {id: <first id>}`), `DeepLinked` (`?view=graph&node=<failed node>`), `NotFound` (`id: 'nope'`, shows not-found with a link back to `/records`), `InvalidUrl`.
- **Tests:** service — filters combine with AND; `countConversations(draft)` equals `queryConversations(draft).total`; saved views persist across calls until `resetMockStore()`. Spec extra — "a row link opens the detail route" (href equals `/aiux/dashboard-boilerplate/records/<id>`); "density survives a reload of the story".

### Task 10: Admin — `/admin` (wave C)

- **URL schema:** `tab` enum of entity ids (from the admin fixture's tabs) default first; `query` string (see *Decisions*); `page` int ≥ 1. Sort and the open form stay local.
- **Service:** `queryEntity({entity, conditions, page}) → Promise<{columns, rows, pagination}>`, `saveRecord({entity, values, mode}) → Promise<{ok: true, id} | {ok: false, message}>` (errors: required field empty, duplicate name), `deleteRecord({entity, id})`, `ALLOWED_FIELDS[entity]`, `ALLOWED_OPERATORS`.
- **Events:** `tab-change` → URL (clears `query`, `page`); `filters-apply` → `query`; `page-change` → `page`; `refresh` → `reload()`; `save` → `saveRecord`, then **always** set `editor.saveStatus = {state: ok ? 'saved' : 'error', saveId, message}` (also on a thrown error → `error`), then `reload()` on success with a toast; `delete` → `deleteRecord`, toast, `reload()` (page clamps).
- **DeepLinked:** `?tab=<second tab>&query=<one condition>` → that tab active and its condition shown.
- **Tests:** service — `query` with a non-allowlisted field drops it; duplicate name → `{ok: false}`; delete of the only row on page 3 → page 2. Spec extra — "a failed save shows the error and keeps the editor open"; "a successful save closes the editor and shows the toast".

### Task 11: Responsive and dark-theme check (wave C, orchestrator only)

No new files unless a finding requires one. Open every `Pages/*` story in the visual report at 320/390/834/1440 in light and dark; compare with the boards (including `OverviewDark`). Any layout gap is a component finding: fix it in the component with its own spec test, reviewed like a component task.

---

### Task 12: Build and real-app smoke

**Files:** Create `tests/app/pages.smoke.spec.mjs` and `playwright.app.config.mjs` (`baseURL: http://localhost:8029/aiux/dashboard-boilerplate`, not part of `pnpm test`), script `"test:app": "playwright test -c playwright.app.config.mjs"`.

- [ ] **Step 1:** `pnpm run build` → exit 0 (fixtures, stories and tests excluded).
- [ ] **Step 2:** smoke tests, one per route in the brief's table: open the deep link, assert the page heading and one piece of URL state; on Logs, change the level, press Back, assert the previous level. Nav: clicking each item lands on its route and marks it active.
- [ ] **Step 3:** run against `pnpm run dev` (port 8029). If the dev app cannot load because of the instance (Task 0 Step 3), record it in the PR as not run, with the reason, and rely on the Storybook page suites.
- [ ] **Step 4: Commit** `git commit -m "Add a real-app smoke test for every route"`

### Task 13: Pull request and Opus review loop

- [ ] **Step 1:** full gate (`pnpm lint && pnpm run test:unit && pnpm run test:stories && pnpm run test:visual`); record counts and the slow-test report.
- [ ] **Step 2:** push `lucasschirm-app/pages`; open the PR against `lucasschirm-app/Design` with: pages and routes table, URL-state rules, mock-data note ("static mock only, services replaceable"), known gaps (nav badges and group headings, results of Task 12), test counts.
- [ ] **Step 3:** `pr-reviewer` (Opus) on the whole diff; fix findings through developer → reviewer; repeat until a round returns `CLEAN`; re-run the full gate on the final commit and update the PR body.
