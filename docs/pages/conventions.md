# Page conventions

Rules for the route pages under `src/lux/pages` and their mock data under `src/lux/data`. The plan is `docs/superpowers/plans/2026-12-20-dashboard-pages.md`.

## Routing facts

Verified on 2026-12-20 against `@servicenow/aiux` 23.41.7 (Task 0).

1. **Loader data is read-only on the element.** `page.loaderData` is a getter over `window.__COMPONENT_DATA__[tag]`. Outside the runtime (Storybook) deliver it with the public `element.setLoaderData(data)` **before** the element connects; that also stops the element's standalone self-loader (`_maybeSelfRunLoader`) from running.
2. **`navigate()` needs a router.** Without a global router, `navigate` from `@servicenow/aiux/aiux-client` falls back to `window.location.href = path` (a full page load). Storybook installs a stub with `setGlobalRouter` in `.storybook/preview.js` that records each call (`{path, query, shallow, replace}`) in `window.__aiuxMocks.navigations`, reset before every story, and never changes the iframe URL.
3. **Shallow navigation only writes the URL.** `navigate(path, {shallow: true, query, replace})` commits the history entry and returns; loaders do not run. A non-shallow navigation fetches route data and re-runs loaders. (`inPlace: true` with `shallow` re-runs route data on the server without remounting; pages do not use it, because mock data is local.)
4. **Back and forward re-run the loader.** The router's `popstate` handler calls a full `navigate(path, {pushState: false, query})` when the path or query differs, so the page receives new `loaderData`. Pages must adopt a changed `loaderData` (compare by identity in `willUpdate`) and must not add their own `popstate` listener.
5. **Nested dynamic routes build.** `pages/records/page.js` next to `pages/records/[id]/page.js` builds (`pnpm run build`); the dynamic segment is emitted as `_id_` and read as `ctx.params.id`.
6. **The build only routes a `page.js` whose class visibly extends a page base.** `findPages` in the SDK tests the file text against `class X extends AIUXElement` (or `AIUXDashboard`, `AIUXComposedPage`) or `class X extends Mixin(AIUXElement)`; any other `page.js` is skipped silently as a helper. So `DashboardPage` is a mixin and every page reads `export default class LogsPage extends DashboardPage(AIUXElement)`. Found by `pnpm run build` (Storybook renders pages either way), which is why the build is part of every page gate.
7. **The runtime floor.** `pnpm run build` fails when a page uses a component attribute or property that no production zone serves yet (`[platform] … not served by the floor`, data in `node_modules/@servicenow/aiux/core/sdk/vendor/runtime-floor.json`). Use the floor-served alternative (e.g. node-map `node-component-tag` instead of per-node `component` + `allowedComponentTags`) or drop the feature with a comment.

## File set per route

| File | Role | Imports allowed |
|---|---|---|
| `src/lux/data/<domain>-mock.js` | Seeded dataset (`createRandom(seed)`, timestamps from `MOCK_NOW`) | `src/lux/data/**` only |
| `src/lux/data/<domain>-service.js` (+ `.test.js`) | `async` queries and mutations; awaits `mockLatency()` once per call; in-memory state registers with `registerStore` | `src/lux/data/**` only |
| `src/lux/pages/<route>/messages.js` | `export function messages()` returning every page string as `i18n.getMessage('<literal>', [params])` | `@servicenow/aiux/aiux-services` |
| `src/lux/pages/<route>/view-model.js` (+ `.test.js`) | Pure `to<Name>Data(result, state, messages, {basePath, loading, error})` → the template's `data` | none from `@servicenow/aiux` or `lit` |
| `src/lux/pages/<route>/page.js` | `export default class XPage extends DashboardPage(AIUXElement)` (the mixin form is required, routing fact 6): schema, `loadResult`, `title`, `render()` of one template, event handlers | page base, messages, view model, service, template |
| `src/lux/pages/<route>/<route>-page.stories.js` | `Pages/<Name>` stories via `pageStory(Page, {query, params, pagePath})` | `@playbook/story` |
| `tests/storybook/<route>-page.spec.mjs` | Behaviour spec | `./support/story.mjs`, `./support/pages.mjs` |

Pure modules are what `node --test` can load: `@servicenow/aiux/aiux-services` throws "document is not defined" under node.

## Page rules

- `render()` returns exactly one template element with `.data=${toXData(...)}` and the template's event listeners. No other markup, classes or styles (`:host{display:contents}` comes from `DashboardPage`).
- URL state: the schema lists every key from the brief's routes table for the route. A free-form `string` field whose value has a grammar (`sort=key:dir`, `range`) sets `normalize` (returns the canonical value or `null`), so an invalid hand-edited value reads as the default and is never written back; ranges use `normalize: (value) => rangeToParam(rangeFromParam(value))`. Filter/search changes push, typing and view/node selection replace (`setUrlState(patch, {replace: true})`); a non-`page` change resets `page` to 1.
- Local state (presentation only) lives in the template; the page never mirrors it.
- Never `Date.now()`, `window`, `document` or `localStorage` in services, view models or loaders. Per-viewer preferences: `connectedCallback` behind `isServer`, `try/catch`.
- App links in data are `${basePath}/<route>`; templates pass them through `safeHref`.
- The page handles every event its template emits. An event that needs no data change still gets a handler comment explaining why (for example, Analytics `topic-change` stays in the template).

## Story set and spec per page

Stories: `Default`, `DeepLinked`, `Empty`, `InvalidUrl`, plus the page-specific ones in the plan. Spec: the common tests in the plan's *Page tasks — common shape* plus the page's own. Read recorded navigations with `navigations(page)` and the template's current data with `templateData(page, tag)`.

## Gate per page

```bash
pnpm run build   # must list the route's page and end without a [platform] error; then git checkout src/fluent/generated/keys.ts
pnpm exec eslint src/lux/pages/<route> src/lux/data tests/storybook/<route>-page.spec.mjs
node --test "src/lux/pages/<route>/**/*.test.js" "src/lux/data/<domain>*.test.js"
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/<route>-page.spec.mjs --workers=2 --output=test-results/<route>
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/all-stories.spec.mjs -g "pages-<route>--" --workers=2 --output=test-results/<route>s
PW_REUSE_STORYBOOK=1 pnpm exec playwright test -c playwright.visual.config.mjs -g "pages-<route>--" --workers=2 --output=test-results/<route>v
```

## Live-data pages

`/incidents` and `/incidents/[id]` (`src/lux/pages/incidents/`) show the instance's `incident` table through packaged AIUX components (`aiux-list-connected`, `aiux-record-provider`, `aiux-record-header`, `aiux-record-form`). They are an exception to the mock-data rules above: they have no `src/lux/data` service, no `*-page.stories.js` and no `tests/storybook` spec. The rules that still apply: the routing rules live in a pure `view-model.js` tested with `node --test`, and every string comes from `messages.js`. They are verified by `pnpm run build`, lint, `view-model.test.js` and the real-app smoke `tests/app/incidents.smoke.spec.mjs`. Design: `docs/superpowers/specs/2026-12-24-incident-list-and-form-design.md`.

## DashboardPage contract

`src/lux/pages/shared/dashboard-page.js`, a mixin applied by every route page: `class XPage extends DashboardPage(AIUXElement)`.

| Member | Kind | Meaning |
|---|---|---|
| `static urlSchema` | subclass | `UrlSchema` for `readUrlState` / `toUrlQuery`; every key is a lower-case URL param |
| `static async loadResult(state, {params, basePath})` | subclass | Calls the route's service; may reject |
| `static title()` | subclass | `i18n.getMessage('<Page>')`; set as the document title in `firstUpdated` (WCAG 2.4.2) |
| `static async loader(ctx)` | base | `{state, result, error, params, basePath, pagePath}`; a rejected `loadResult` gives `result: null, error: true`, never a throw |
| `state`, `result`, `loadError`, `loading`, `params`, `basePath`, `pagePath` | base, reactive | Adopted from `loaderData` whenever its identity changes, then updated by `setUrlState` / `reload` |
| `setUrlState(patch, {replace = false})` | base | Merges the patch, resets `page` to 1 when another key changes, `navigate(pagePath, {shallow: true, replace, query})`, then `reload()` |
| `static dataKeys` | subclass, optional | URL keys that change what `loadResult` returns; a change to any other key (drawer row, selected node, a tab of data already loaded) writes the URL without reloading or resetting `page`. Default `null`: every key |
| `static canonicalState(state, result)` | subclass, optional | Returns `state` with values the loaded result proves invalid (unknown widget id, node, saved view) set to their defaults; runs before every push so a hand-edited value is never written back |
| `reload()` | base | Re-runs `loadResult` through `createLatest()`: only the newest call may set `result`; a current rejection sets `loadError` and keeps the previous `result` |

Further rules:

- Tag `x-2350307-dashboar-dashboard-boilerplate-<route>-page`, decorated `@global(false)` (from `decorators` in `@servicenow/aiux/aiux-components-core`).
- Plurals: `i18n.getMessage` only substitutes `{0}` placeholders (no ICU plural). Write two complete messages, one for a count of 1 and one for the rest, and pick one by count in `messages.js` (`count === 1 ? i18n.getMessage('Compared with the previous day') : i18n.getMessage('Compared with the previous {0} days', [count])`). Never build a sentence from fragments.
- Raw numbers and ISO dates go to the template unformatted; templates format them. A number embedded in a composed sentence ("733 answered · 30 users") is formatted in `messages.js` with `formatValue` from `src/lux/components/shared/format.js`, never in the pure view model.
- While a reload runs the previous data stays on screen unchanged; only the first load of a page uses the templates' loading states (`loading` is exposed but not mapped to section states).

## Real-app smoke

`pnpm run test:app` (`playwright.app.config.mjs`, `tests/app/`) drives the running app: start `pnpm dev` (port 8029, platform calls pass through to the instance), then run it with `APP_USER` and `APP_PASSWORD` set in the environment (never in a file in the repo). It deep-links every route in the routes table, checks the template received the URL state, uses the sidebar, and checks Back. Add a deep link there for any new route or URL key. It is not part of `pnpm test` because it needs the instance.

