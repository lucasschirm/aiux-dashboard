# Page conventions

Rules for the route pages under `src/lux/pages` and their mock data under `src/lux/data`. The plan is `docs/superpowers/plans/2026-12-20-dashboard-pages.md`.

## Routing facts

Verified on 2026-12-20 against `@servicenow/aiux` 23.41.7 (Task 0).

1. **Loader data is read-only on the element.** `page.loaderData` is a getter over `window.__COMPONENT_DATA__[tag]`. Outside the runtime (Storybook) deliver it with the public `element.setLoaderData(data)` **before** the element connects; that also stops the element's standalone self-loader (`_maybeSelfRunLoader`) from running.
2. **`navigate()` needs a router.** Without a global router, `navigate` from `@servicenow/aiux/aiux-client` falls back to `window.location.href = path` (a full page load). Storybook installs a stub with `setGlobalRouter` in `.storybook/preview.js` that records each call (`{path, query, shallow, replace}`) in `window.__aiuxMocks.navigations`, reset before every story, and never changes the iframe URL.
3. **Shallow navigation only writes the URL.** `navigate(path, {shallow: true, query, replace})` commits the history entry and returns; loaders do not run. A non-shallow navigation fetches route data and re-runs loaders. (`inPlace: true` with `shallow` re-runs route data on the server without remounting; pages do not use it, because mock data is local.)
4. **Back and forward re-run the loader.** The router's `popstate` handler calls a full `navigate(path, {pushState: false, query})` when the path or query differs, so the page receives new `loaderData`. Pages must adopt a changed `loaderData` (compare by identity in `willUpdate`) and must not add their own `popstate` listener.
5. **Nested dynamic routes build.** `pages/records/page.js` next to `pages/records/[id]/page.js` builds (`pnpm run build`); the dynamic segment is emitted as `_id_` and read as `ctx.params.id`.
