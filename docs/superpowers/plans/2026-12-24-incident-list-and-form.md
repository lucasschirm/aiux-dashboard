# Incident list and form pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `/incidents` (list) and `/incidents/<id>` (form) pages on live `incident` data.

**Architecture:** Two route pages on the existing `DashboardPage` mixin wrap the packaged `aiux-list-connected` and `aiux-record-provider` + `aiux-record-actions` + `aiux-record-form`. All routing decisions live in one pure module tested with `node:test`; the pages only wire events to it.

**Tech Stack:** `@servicenow/aiux`, Lit, Tailwind/DaisyUI, `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-incident-list-and-form-design.md`

## Global Constraints

- Before UI code, load the `aiux:aiux-build`, `ui-discovery`, `accessibility` and `internationalization` skills.
- Pages extend `DashboardPage(AIUXElement)`; tags `x-2350307-dashboar-dashboard-boilerplate-<name>-page`; `@global(false)`.
- Imports use `@servicenow/aiux/<name>`. Guard browser globals with `isServer`.
- Every user string is `i18n.getMessage('<literal>')`, in `messages.js`.
- Default list filter: `active=true`. No related lists or attachments. The packaged form's activity stream and compose box stay.
- No Storybook page stories (spec exception).
- `pnpm build` must list both routes with no `[platform]` error; then `git checkout src/fluent/generated/keys.ts`.
- No git identity is configured. Commit with `git -c user.name="$(git log -1 --no-merges --format=%an)" -c user.email="$(git log -1 --no-merges --format=%ae)" commit`; do not change git config.

## Review Focus

- A link to a non-incident record (caller, group) must open that record, never the incident form with a foreign sys_id (Task 1 test).
- A user who clears every filter must stay on "all incidents" after reload or Back, not snap back to active only (Task 1 test).
- A hand-edited `/incidents/abc` shows a "not found" message, not a broken form (Task 1 test).
- Ctrl/Cmd/middle click on a row should not replace the current tab (Task 1 test).
- After saving a new incident the user should not stay on `/incidents/-1`, where a second save could create a duplicate (Task 3 smoke check).

---

### Task 1: Routing rules and sidebar item

**Files:**
- Create: `src/lux/pages/incidents/view-model.js`, `src/lux/pages/incidents/view-model.test.js`
- Modify: `src/lux/navigation.js`, `src/lux/navigation.test.js`, `src/lux/application.js`

**Interfaces (Produces):**
- `DEFAULT_QUERY = 'active=true'`
- `toListQuery(param: string): string`, `toQueryParam(query: string): string`
- `isRecordId(id: string): boolean` (32 lowercase hex, or `'-1'`)
- `recordTarget(detail: {referenceTable?, referenceSysId?, listTable?, listSysId?, isPrimaryClick?}): {path, newTab} | {href, newTab} | null`
  - table = `referenceTable || listTable`; id = `referenceSysId || listSysId`
  - incident with a valid id: `{path: '/incidents/<id>'}`; other table: `{href: '/<table>.do?sys_id=<id>'}` with `newTab: true`
  - `newTab` is also true when `isPrimaryClick === false`; missing table/id or a table not matching `^[a-z0-9_]+$`: `null`

- [ ] **Step 1: Write the failing tests** in `view-model.test.js`

```js
test('list query keeps "all" distinct from the default', () => {
  assert.equal(toListQuery(''), 'active=true');
  assert.equal(toListQuery('all'), '');
  assert.equal(toQueryParam('active=true'), '');
  assert.equal(toQueryParam(''), 'all');
  assert.equal(toListQuery(toQueryParam('priority=1^ORDERBYnumber')), 'priority=1^ORDERBYnumber');
});

test('isRecordId', () => {
  assert.equal(isRecordId('a'.repeat(32)), true);
  assert.equal(isRecordId('-1'), true);
  assert.equal(isRecordId('abc'), false);
  assert.equal(isRecordId(undefined), false);
});

test('recordTarget', () => {
  const id = 'a'.repeat(32);
  assert.deepEqual(recordTarget({listTable: 'incident', listSysId: id}), {path: `/incidents/${id}`, newTab: false});
  assert.deepEqual(recordTarget({listTable: 'incident', listSysId: '-1'}), {path: '/incidents/-1', newTab: false});
  assert.deepEqual(recordTarget({listTable: 'incident', listSysId: id, referenceTable: 'sys_user', referenceSysId: id}),
    {href: `/sys_user.do?sys_id=${id}`, newTab: true});
  assert.equal(recordTarget({listTable: 'incident', listSysId: id, isPrimaryClick: false}).newTab, true);
  assert.equal(recordTarget({listTable: 'incident'}), null);
  assert.equal(recordTarget({referenceTable: '../x', referenceSysId: id}), null);
});
```

In `navigation.test.js`: add `incidents: 'Incidents'` to `TITLES`, add `'Incidents:/incidents'` after `'Records:/records'` in the order test (rename it to "eight pages"), and add `assert.deepEqual(activeTitles(withActive(items, '/incidents/-1')), ['Incidents']);`.

- [ ] **Step 2:** Run `pnpm test:unit`. Expected: FAIL (module missing, nav order).
- [ ] **Step 3:** Implement the module (no `aiux` or `lit` imports). Add the nav item (`icon: 'list'`, `hideToolbar: true`) and its title in `application.js`.
- [ ] **Step 4:** Run `pnpm test:unit`. Expected: PASS.
- [ ] **Step 5:** Commit "Add incident routing rules and sidebar item".

### Task 2: List page

**Files:**
- Create: `src/lux/pages/incidents/page.js`, `messages.js`, `open-record.js` (in the same folder)

**Interfaces:**
- Consumes: Task 1 functions.
- Produces: `openRecord(detail, basePath): void` (applies `recordTarget`: `navigate(path)`, or `window.open` with `noopener` for `newTab`/`href`, prefixing `basePath` on a new-tab app path; no-op on the server or for `null`); `messages()` returning `{title: 'Incidents', newTitle: 'New incident', recordTitle: 'Incident', back: 'Back to incidents', notFound: 'Incident not found'}`.

- [ ] **Step 1:** Write the page: `urlSchema = {query: {type: 'string', default: ''}}`; `loadResult` returns `null`; `title()` is `messages().title`. Render `aiux-list-connected table="incident"` with `.query=${toListQuery(this.state.query)}` and `.listOptions=${{heading: title, headerSize: 'lg', showSplitViewButton: true}}` (module-level or cached, not a new object per render), inside `<div class="flex h-full min-h-0 flex-col">`.
- [ ] **Step 2:** Wire events: `aiux-list-connected:query-updated` → `setUrlState({query: toQueryParam(detail.query)}, {replace: true})`; `:reference-link-clicked` → `openRecord`; `:redirect` → `openRecord` with `{referenceTable: detail.redirect.type_metadata?.table, referenceSysId: detail.redirect.type_metadata?.sys_id}`.
- [ ] **Step 3:** Run `pnpm lint && pnpm build`. Expected: clean, `/incidents` listed. Restore `keys.ts`.
- [ ] **Step 4:** Commit "Add the incident list page".

### Task 3: Form page, smoke test and docs

**Files:**
- Create: `src/lux/pages/incidents/[id]/page.js`, `tests/app/incidents.smoke.spec.mjs`
- Modify: `docs/pages/conventions.md`

**Interfaces:** Consumes `isRecordId`, `openRecord`, `messages`.

- [ ] **Step 1:** Write the smoke spec (skips without `APP_USER`/`APP_PASSWORD`, like `pages.smoke.spec.mjs`):
  - `/incidents` shows the heading "Incidents" and at least one row; clicking the first number link lands on `/incidents/[0-9a-f]{32}` with a Short description field.
  - `/incidents/-1` shows the new-record form; filling Short description with "AIUX smoke test" and saving leaves a URL that does not end in `/-1`. (This creates a record on the instance, so run it only when `APP_ALLOW_WRITES` is set.)
  - `/incidents/abc` shows "Incident not found".
- [ ] **Step 2:** Write the page. `loadResult` returns `null`; `id = this.params.id`. Invalid id: `h1` "Incident not found" and the back link. Valid: back link, then `aiux-record-provider table="incident" .sysId=${id} .onOpenRecord .onOpenList` containing `aiux-record-header` (`.suppressBreadcrumb=${true}`; it shows the title and UI action buttons and sets the page title) and `aiux-record-form`. `onOpenRecord(table, sysId)` → `openRecord({referenceTable: table, referenceSysId: sysId}, basePath)`, ignoring a call for the current record; `onOpenList(table)` → `navigate('/incidents')` when `table === 'incident'`. Back link is an `<a href="${basePath}/incidents">` that uses `navigate` on an unmodified primary click. The page scrolls (`h-full overflow-auto`). `title()` is `recordTitle` until the header publishes the record's own.
- [ ] **Step 3:** In `docs/pages/conventions.md`, add a section "Live-data pages": `/incidents` and `/incidents/[id]` use packaged platform components, so the mock-data, template-only and story rules don't apply; they are verified by build, lint, `view-model.test.js` and the app smoke.
- [ ] **Step 4:** Run `pnpm lint && pnpm build && pnpm test`. Expected: PASS, both routes listed. Restore `keys.ts`.
- [ ] **Step 5:** With instance credentials, run `pnpm dev` and `pnpm test:app`. If a new record stays on `/-1` after saving, navigate from the provider's `formHandlers.onSubmitSucceeded`. Without credentials, report the smoke as not run.
- [ ] **Step 6:** Commit "Add the incident form page".
