# Storybook harness internals

Why the harness looks the way it does, and how to diagnose it. Read this when
Storybook fails to boot, a platform call behaves oddly, or `@servicenow/aiux`
changed version. The SKILL.md covers authoring; this file covers the machinery.

Files: `.storybook/main.js`, `.storybook/aiux-vite.mjs` (Vite preset),
`.storybook/aiux-mocks.mjs` (pure router), `.storybook/install-aiux-mocks.js`
(browser wiring), `.storybook/preview.js` (globals, theme, loader),
`.storybook/static/aiux/assets/core/` (stub modules).

## Spike findings (2026-12-18)

Each finding is a constraint the AIUX runtime imposes. The symptom column says
what you see when the constraint is broken.

| # | Finding | Where it lives | Symptom if broken |
| --- | --- | --- | --- |
| 1 | Compile app code with the framework's transform, `createSwcRollupPlugin` from `@servicenow/aiux/aiux-commons/swc-transform` (legacy decorators). Plain esbuild decorators are a different decorator shape. | `aiuxViteConfig` → `plugins` (`enforce: 'pre'`) | Decorated widgets (`@customElement`, `@server`) do not register or read their metadata; the element is undefined in the story |
| 2 | Stub three private packages with the exact exports from `SSR_STUB_SOURCE` in `node_modules/@servicenow/aiux/public-dev-server/server/src/resolve-hook.js`: `@servicenow/ui-analytics-integrator`, `@servicenow/analytics-query-contract`, `@servicenow/mobile-app-bridge-lit`. | `PRIVATE_STUBS` + `stubPlugin` (`resolveId`/`load`) | Vite cannot resolve the private package, or the runtime calls a missing export at boot |
| 3 | Rewrite the literal `process.env.AIUX_VERSION` to `undefined` in a transform. **Never** use Vite `define` for it. | `stubPlugin.transform` | `define` creates a fake `process` global; the framework's `isNode` check then becomes true and the runtime takes its Node branch and crashes at boot |
| 4 | Pre-bundle the two CJS dependencies `@adobe/leonardo-contrast-colors` and `sanitize-html`. `sn-http-request` is not listed: it is not installed (the runtime bundles it into the aiux vN build). Exclude `@servicenow/aiux` from pre-bundling. | `optimizeDeps.include` / `optimizeDeps.exclude` | CJS interop errors (missing default or named export) for the two packages; top-level-await or dynamic `vN` import errors if `@servicenow/aiux` is pre-bundled |
| 5 | Base styles come from the platform sheet `components/core/src/styles/tailwindStyles.css`. Serve it as **raw CSS** and point `globalThis.__TAILWIND_CSS_URL__` at it. Plain `.btn`, `.card` and `.badge` do not exist; use `aiux-btn`, `aiux-card`, `aiux-badge-*`. App-only and arbitrary-value classes need the delta sheet from `buildAppTailwind`, served through `globalThis.__APP_TAILWIND_CSS_URL__`. | `main.js` `staticDirs` (`/__aiux/styles`), `preview.js` globals, `generateAppTailwind` | If served through Vite, the `.css` URL comes back as a JS module and no styles apply. Unstyled widgets, or classes like `min-w-[16rem]` silently doing nothing |
| 6 | Widget server calls are `POST /api/now/aix/widget/<tag>` (or `/api/now/aiux_obo_service/widget/<tag>`) with body `{input, options, context}`; the response is `{result: {data}}`. `this.server.get()` resolves `undefined` on a non-OK or unparseable response; it does not throw. | `widgetMock`, `DEFAULT_MOCKS` | A widget that shows its error state with no error in the console; check the `unmocked` list and the status code |
| 7 | theme-service calls `window.fetch('/api/now/ui/user/current/preferences?...')`. HTTP 200 `{"result":{}}` means "unset". | `DEFAULT_MOCKS` preferences `restMock`; `installAiuxMocks` `window.fetch` wrapper | Without the mock the runtime's preferences call is unmocked in every story, and the smoke test fails on it |
| 8 | Something lazily imports `/aiux/assets/core/aiel.js`. Serve an empty ES module there. `fonts.css` expects fonts under `/aiux/assets/core/fonts/`. | `.storybook/static/aiux/assets/core/aiel.js` (empty), `staticDirs` font mapping | A failed dynamic import in the console, or missing fonts (fallback typeface, wrong text metrics) |

`.storybook/static/aiux/assets/core/aiex.js` is an empty stub added because the
runtime requests it. Add an empty stub whenever the runtime requests a missing
`/aiux/assets/core/*.js`.

## Lessons from implementation

| Symptom | Cause | Fix |
| --- | --- | --- |
| Smoke test fails with "could not render" or "no content" on a Lit-template story | Storybook 11 wraps a Lit-template `render` in a `DIV` under `#storybook-root`, so `firstElementChild` is the wrapper, which has no shadow root | Return an HTML string from `render` (see status-card stories) |
| `element.shadowRoot` is `null` in a spec | Same wrapper as above | Same fix |
| `calls(page, '/widget/')` records the call, but `body` is `undefined`, so an assertion on `body.options` fails | The AIUX client sends the parsed JSON on `config.data`; `config.body` is unset on that path. Before commit `a58e905` every recorded body was `undefined` | `install-aiux-mocks.js` reads `config.body ?? config.data`. Keep it |
| A spec fails, and the mock was changed with `page.evaluate` | Mocks hold functions. They cannot be serialised into `evaluate`, and `window.__aiuxMocks` holds the live router | Use `setWidgetMock(page, …)` or call `window.__aiuxMocks.setStoryMocks` inside the page |
| Call counts are off by one after a mock change | `setStoryMocks` clears `calls` and `unmocked`; the initial load may still be in flight | Wait for the rendered value, then change the mock, then act |
| Colours are transparent; `--color-base-100` is empty; axe contrast results are meaningless | `generateThemeCSS(AppTheme)` only emits per-theme overrides. The base tokens come from `generateThemeVariablesCSS()` | `preview.js` injects `aiux-theme-variables` first, then the app blocks |
| `theme.spec.mjs` fails: `--radius-selector` is the base value | Equal specificity: the base block (`[data-theme="light"]`) and the app shape block (`theme-shape`) both match. The later `<head>` block wins | The base block must be appended before the app blocks. Do not reorder |
| Focus is lost after Refresh or Retry | The control is removed or recreated during a reload, or `disabled` is used | Keep the state `ready` during a reload (`_busy`); use `aria-disabled`; refocus `[data-refresh]` after Retry |
| Two quick Refresh clicks send two requests | The in-flight guard is checked after an `await` | Set `_fetching = true` synchronously before the first `await` |
| Story asks for a `query` and the server builds a free-form encoded query | Client-supplied encoded queries are a data-extraction path (GlideAggregate ignores row ACLs) | Replace it with a fixed allowlist key (`filter`), as status-card does |
| `pnpm build` leaves `src/fluent/generated/keys.ts` untracked | The build generates it | Delete it before committing; do not commit it |
| `.storybook/storybook.lock` appears after a test run | Storybook writes a lock file while it runs. It is git-ignored, so it is harmless | Nothing to do. If a new Storybook refuses to start, check that no other instance is running, then delete the file |

## Known limitations (accepted, tracked)

- **Smoke content check reads `firstElementChild`.** It does not walk into
  wrappers. A Lit-template story therefore fails loudly (no content), which is the
  intended safety net, but the fix is to render a string, not to relax the check.
- **Runtime boot calls are reported, not cleared.** Boot calls happen before
  `setStoryMocks` runs. `preview.js` copies the router's log into
  `window.__aiuxMocks.bootUnmocked` at the first loader call, and the smoke test
  asserts it is empty. `bootUnmocked` is captured once per page load (only the
  first loader call copies it), so an unmocked boot call from a future
  `@servicenow/aiux` upgrade fails the smoke test. Add a default mock for a new
  boot call.
- **`analytics-query-contract` stub exports `{}` for its schemas,** not zod
  `z.any()` as the dev server does. `.parse()` on them would throw. Only matters
  once a visualisation story exists; fix the stub then.

## Route pages

A page takes its data from `static loader(ctx)` through `this.loaderData`, a
getter over `window.__COMPONENT_DATA__[localName]`. Storybook never runs the
runtime, so `pageStory()` (`.storybook/story-helpers.mjs`) calls the loader in
a story loader and hands the result to the element with the public
`setLoaderData(data)` before it connects. `navigate()` would do a full page load
without a router, so `.storybook/preview.js` installs a stub with
`setGlobalRouter` that records each call in `window.__aiuxMocks.navigations`.
Details: `docs/pages/conventions.md` (Routing facts).

## Not supported yet

Do not write stories or specs for this until the harness supports it. The
harness has no hook for it.

- **Layouts (`aiux-app-layout`).** `AIUXAppLayoutElement.connectedCallback` calls
  `registerFetchInterceptor(...)` (around lines 2400 and 2477 of the same file).
  The interceptor is a single slot (`components/core/src/aiux-fetch.js`,
  `_interceptor = fn`), so rendering a layout replaces the harness mock
  interceptor. Every later `aiuxFetch` then goes through SHR batching
  (`POST /api/now/v1/batch`), and the widget mocks stop matching.

## Troubleshooting: symptom → cause → fix

| Symptom | Cause | Fix |
| --- | --- | --- |
| Storybook fails at boot with the runtime's Node branch, a crash in an `isNode` path | `process.env.AIUX_VERSION` was replaced with `define`, creating a `process` global (finding 3) | Remove any `define` for it; keep the `stubPlugin` transform |
| Vite cannot resolve `@servicenow/ui-analytics-integrator`, `@servicenow/analytics-query-contract` or `@servicenow/mobile-app-bridge-lit` | A private package is imported but not stubbed (finding 2) | Add the exact export list to `PRIVATE_STUBS`, copied from `SSR_STUB_SOURCE` |
| A decorated widget is not defined; the story shows the tag as an unknown element | App code compiled with the wrong decorator transform (finding 1), or the file is not imported by the story | Confirm `createSwcRollupPlugin` is in the plugins; add `import './index.js'` to the story |
| Vite error about an unexpected token in `tailwindStyles.css` | The platform CSS is served through Vite and wrapped as JS (finding 5) | Serve it from `staticDirs` at `/__aiux/styles`; keep `__TAILWIND_CSS_URL__` pointing there |
| `.btn`, `.card` or `.badge` do nothing | Those classes are not in the platform sheet (finding 5) | Use `aiux-btn`, `aiux-card`, `aiux-badge-*` |
| An app-only or arbitrary Tailwind class has no effect | The app delta sheet is stale or missing | Check `.storybook/.generated/app-tailwind.css` exists and contains the class. The watcher regenerates on change in `src/lux` or `tailwind.app.css`; restart Storybook if it did not |
| Pre-bundling fails on `@servicenow/aiux` (top-level await, `vN` dynamic import) | The package was pre-bundled (finding 4) | Keep `optimizeDeps.exclude: ['@servicenow/aiux']` |
| CJS export or default-import error from one of the three pre-bundled packages | An entry is missing from `optimizeDeps.include` (finding 4) | Add it under `'@servicenow/aiux > <pkg>'` |
| 404 or failed dynamic import of `/aiux/assets/core/*.js` | A runtime module is requested that the harness does not serve (finding 8) | Add an empty ES module at `.storybook/static/aiux/assets/core/<name>.js` |
| Fonts fall back to a system typeface | `/aiux/assets/core/fonts` is not mapped (finding 8) | Keep the `staticDirs` entry from `public/fonts` |
| The story shows a stale or loading state but the smoke test is green | `AIUXWidgetElement` swallows render exceptions and logs `Widget update error` with `console.error`, so no page error is raised | `openStory` collects console errors too, so the smoke test fails on them. Keep it that way; a regression test in `tests/storybook/harness.spec.mjs` covers it |
| Widget shows its error text and no request is visible | The call was unmocked (501). Or the tag does not match the mock exactly | Read the smoke test's named request or `unmocked(page)`; check the tag in `widgetMock` against the element name |
| `widgetMock` tag matches a different widget | Tags are regex-escaped, but a typo is still a typo: `…-status-card` does not match `…-status-card-2` | Compare the tag character by character with the element name |
| Story reports "Storybook could not render" | Custom element not defined, or the story threw while rendering | Read `#error-message` (`openStory` includes it in the error); confirm the import and tag |
| `pnpm run test:stories` reports port 6006 in use | Another Storybook run (possibly from another worktree) holds the port | Stop it, or set `STORYBOOK_PORT=<free port>`. Set `PW_REUSE_STORYBOOK=1` only to reuse a server you started from this worktree |
| `pnpm test` fails only after `@servicenow/aiux` changed version | The harness depends on the package's internals (see the upgrade procedure) | Run the upgrade procedure below |

## Upgrading `@servicenow/aiux`

`package.json` declares `"@servicenow/aiux": "latest"`. The lockfile fixes the
resolved version (23.41.7 at the time of writing), so it changes only when the
lockfile is refreshed. Refresh deliberately (for example
`pnpm update @servicenow/aiux`), then:

1. Run `pnpm test`. The smoke test over every story and the specs are the guard.
2. If it fails, diff the new `SSR_STUB_SOURCE` in
   `node_modules/@servicenow/aiux/public-dev-server/server/src/resolve-hook.js`
   against `PRIVATE_STUBS` in `.storybook/aiux-vite.mjs`. Add or update stubs.
3. Compare the CJS list with the package's dependencies. Update
   `optimizeDeps.include` if a new CJS package appears.
4. Confirm each name the harness imports still exists:
   `createSwcRollupPlugin` (`@servicenow/aiux/aiux-commons/swc-transform`),
   `buildAppTailwind` (`@servicenow/aiux/aiux-sdk/src/build-runtime-manifest/build-tailwind/build-app-tailwind.js`),
   `registerFetchInterceptor`, `generateThemeCSS` (`@servicenow/aiux/aiux-components-core`),
   `generateThemeVariablesCSS` (`@servicenow/aiux/aiux-theme`),
   `tailwindStyles.css`, and the literal `process.env.AIUX_VERSION` in the runtime.
5. Re-run `pnpm test` and `pnpm lint`, then `pnpm build`.
