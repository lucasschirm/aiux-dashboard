# Dashboard Boilerplate Component Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan group-by-group. Steps use checkbox (`- [ ]`) syntax for tracking. Developer agents run on **Haiku**, component reviewers on **Sonnet**, the pull-request reviewer on **Opus**; the orchestrator coordinates them (see *Execution process*).

**Goal:** Build every presentational component the Dashboard Boilerplate design pages need, organised by atomic design (atoms → molecules → organisms → templates), so that each route page later only loads data and passes it to one template.

**Architecture:** Single-file Lit components extending `AIUXElement`, presentational only: data in through properties, user intent out through namespaced `CustomEvent`s, no platform calls. Each component ships with a co-located Storybook CSF3 stories file and a Playwright behaviour spec, per AGENTS.md. A new visual suite screenshots every story at four widths in light and dark themes and checks overflow and dark-mode contrast, so components are known to hold up inside the real layout before any page exists.

**Tech Stack:** Lit 3 + `@servicenow/aiux` (AIUXElement, packaged components), Tailwind 4.1 + DaisyUI `aiux-` classes, Storybook 11 (web-components-vite), Playwright 1.66 + axe-core, `node:test`.

**Spec:** `docs/design/canvas/*.dc.html` (design boards: Overview, Analytics, Leaderboard, Feed, Records, RecordDetail, Admin, Logs, Components, Filters, FiltersMobile, `lux.css`). Read a board's `class Component extends DCLogic` script for data shapes and interactions. Project rules: `AGENTS.md`, `.claude/skills/aiux-storybook-testing/SKILL.md`.

## Global Constraints

- Tag prefix: every tag is `x-2350307-dashboar-dashboard-boilerplate-<name>` (written `<P><name>` below). `<name>` is the component folder name.
- Location: `src/lux/components/<level>/<name>/<name>.js` and `<name>.stories.js`; `<level>` ∈ `atoms | molecules | organisms | templates`. Spec: `tests/storybook/<name>.spec.mjs`. Shared helpers: `src/lux/components/shared/<helper>.js` with `<helper>.test.js` (`node:test`).
- Base class `AIUXElement` from `@servicenow/aiux/aiux-components-core`; never `LitElement`, never `AIUXWidgetElement`, no `@server`, no `aiuxFetch`, no `/api/now` call. Stories meta: `parameters: {aiux: {mocks: []}}`.
- Story title: `Components/<Level>/<Title Case Name>` (e.g. `Components/Atoms/Status Badge` → ids `components-atoms-status-badge--<export>`). `render` returns an HTML string with attribute values escaped by `attr()` and JSON by `json()` from `@playbook/story`.
- Properties: decorators from `lit/decorators.js`; every public property has a field-initializer default and `description: i18n.getMessage('…')`; camelCase properties declare a kebab-case `attribute` (`@property({type: String, attribute: 'value-text'}) valueText = ''`); arrays/objects use `type: Array` / `type: Object` (JSON attributes).
- Events: `this.dispatchEvent(new CustomEvent('dbp-<name>:<action>', {bubbles: true, composed: true, detail}))` via `emit()` from `shared/events.js`. Event names are listed per component; do not invent others.
- Strings: component-owned text (button labels, sr-only text, ARIA labels, captions) uses `i18n.getMessage('<literal>', [params])` from `@servicenow/aiux/aiux-services`, with literal first arguments and `{0}` placeholders. Data text comes from properties untranslated.
- Numbers and dates: components receive raw numbers/ISO strings and format with `formatValue(value, format, options)` from `shared/format.js`. If a `…Text` override is given, show it verbatim. `null | undefined | NaN` render as `—`.
- Styling: `aiux-` DaisyUI classes + Tailwind utilities. No `--now-*` tokens, no hex/rgb literals outside `shared/dataviz.js`. Chart colours come from `shared/dataviz.js` custom properties (`--dbp-series-1…8`, `--dbp-seq-250…650`, `--dbp-status-good|warning|serious|critical`, `--dbp-viz-grid|axis|muted|surface`).
- Responsive: hosts whose layout changes with width set `:host{display:block;container-type:inline-size}` and use Tailwind container variants (`@min-[40rem]:`, `@min-[64rem]:`, `@sm:` …). Page breakpoints (templates): mobile < 40rem, tablet 40–63.99rem, desktop ≥ 64rem, measured on the template host, never the viewport.
- Reflow: no horizontal overflow at a 320 px container, except a table's own scroll region (`role="region"`, `tabindex="0"`, `aria-label`). Long text wraps (`break-words`) or truncates with the full text in `title`.
- Targets: interactive elements ≥ 24×24 px everywhere; ≥ 44 px tall below a 40rem **viewport** (`@media (max-width: 39.99rem)`); container queries are for layout only.
- Links: every data-supplied `href` passes through `safeHref()` (`shared/url.js`); unsafe URLs render as plain text.
- Status is never colour-only: every status colour is paired with text or an icon with a text alternative.
- Motion: only opacity/transform transitions with platform duration tokens, `motion-reduce:` variants, never `transition-all`.
- Packaged components (all verified in `@servicenow/aiux` exports): `aiux-components-tabs` (`aiux-tab-group`), `aiux-components-date-range-picker`, `aiux-components-empty-state-content`, `aiux-components-dialog` (`aiux-dialog`), `aiux-sn-popover`, `aiux-components-alert` (`aiux-alert-message`), `aiux-components-toast`, `aiux-components-loader`, `aiux-components-coe-node-map`, `{FocusTrapController}` from `aiux-controllers`, `{icon}` from `aiux-directive-icon`. **Import them as `@servicenow/aiux/<name>`**: the ui-discovery references print `@servicenow/<name>`, which the app build accepts but Storybook's Vite cannot resolve (verified in Task 0; an alias breaks pre-bundling). Read the reference in full before using one.
- No new npm dependencies. Do not edit `tests/storybook/all-stories.spec.mjs`, `tests/storybook/support/story.mjs` or `.storybook/aiux-mocks.mjs` except in Task 0; never weaken an existing test.
- Never commit `tmp/`. Never commit `.claude/settings.json` (user-local change).

## Decisions (defaults for open questions in the design brief)

| Topic | Decision |
|---|---|
| Charts (Q13) | Custom SVG components; no charting dependency. |
| Graph (Q14) | `execution-graph` wraps packaged `aiux-node-map`. If it cannot render in the Storybook harness without platform calls, fall back to a static SVG graph per board C15 and record the gap in the PR. |
| Side panels (Q15) | `overlay-panel` (custom native `<dialog>` + `FocusTrapController`) provides drawer (`placement="end"`) and bottom sheet (`placement="bottom"`). Pages may instead pass organism content to `openSidePanel`; organisms never depend on their container. Confirmations use packaged `aiux-dialog` via `confirm-dialog`. |
| Flip card (Q16) | Keep the design's face swap; the trigger has `aria-expanded`, focus moves to the back face's "Back" button and returns to the trigger. |
| Loading (Q17) | Skeleton per section via `view-state state="loading"`. |
| Filter builder (Q12) | Custom `condition-builder` that emits structured conditions with allowlisted field keys. Never emits encoded queries: the server must map keys through an allowlist (storybook-testing skill security rules). |
| Mobile tables (Q21) | `data-table` renders `record-list` rows below 40rem when `mobile-layout="list"`; otherwise it scrolls in its region. |
| Segmented control ARIA | One pattern: `role="group"` + buttons with `aria-pressed`, exactly one pressed. |
| Sort first click | Numeric/date columns start descending, text columns ascending; clicking the active column toggles. |
| Toast vs inline notice | Save/delete results use packaged `aiux-toast-notification`; errors stay inline (`aiux-alert-message`). |
| Help "how is this calculated" | `help-popover` (packaged `aiux-sn-popover`) on every help button. |
| Fixture data | `src/lux/components/fixtures/<page>.js`, copied from the board scripts, excluded from the build by `aiux.json` and `.nowpackignore`. |

## Review Focus

1. **Empty or missing data** — `[]`, `null` metrics and absent optional fields must render an empty state or `—`, never `undefined`, `NaN` or a broken SVG path. Every component with data has a spec test asserting the empty rendering; it also has an `Empty` story when its empty rendering shows text (the smoke test rejects stories with no visible text — see `docs/components/conventions.md`). Where this plan lists `Empty` for a component whose empty output has no text, replace the story with that spec test.
2. **Degenerate numbers** — zero totals (division by zero), a single point, all-equal values, negatives and values above 1,000,000 must produce finite geometry and readable labels. Every chart and number-bearing component has an `EdgeValues` story and a spec test asserting no `NaN`/`Infinity` in any SVG attribute.
3. **Long text in narrow containers** — long labels at a 320 px container must wrap or truncate with the full text in `title`, with no horizontal overflow outside a scroll region. Every component has a `LongText` story and a spec test at `{width: 320}` asserting `scrollWidth <= clientWidth` on its root.
4. **Keyboard-only use** — every action is reachable with Tab, operable with Enter/Space (Arrow keys where the pattern requires), shows visible focus, Escape closes overlays and focus returns to the trigger; when an element disappears focus moves to the next logical target. Every interactive component has keyboard spec tests asserting `toBeFocused()`.
5. **Dark theme** — tokens only, no fixed colours; axe colour contrast passes in dark mode and status stays readable. Covered for every story by the visual suite (Task 0, step 4), which runs axe in dark mode.

---

## Execution process (applies to every group task)

Roles:

| Role | Model | Responsibility |
|---|---|---|
| Orchestrator | session model (later the `task-orchestrator` agent, Task 23) | Runs Task 0, starts the shared Storybook, dispatches developers and reviewers, runs wave gates, commits, opens the PR, runs the PR review loop. Never trusts a self-report: re-runs the gates itself. |
| Developer | Haiku (`general-purpose`, `model: haiku`) | Implements one group: components, stories, specs. Fixes review findings. Does not commit; touches only the files listed in its group. |
| Component reviewer | Sonnet (`general-purpose`, `model: sonnet`) | Reviews one group: code, stories and specs against this plan, AGENTS.md, `docs/components/conventions.md`, the accessibility, internationalization and storybook-testing skills; runs the commands; looks at the visual screenshots. Returns findings or `CLEAN`. |
| PR reviewer | Opus (`general-purpose`, `model: opus`) | Reviews the whole PR diff against the plan and the design boards. Returns findings or `CLEAN`. |

Shared Storybook: the orchestrator starts one server per wave with `pnpm exec storybook dev -p 6006 --ci` (background). New story files appear without a restart (verified). Agents never start Storybook; they run Playwright with `PW_REUSE_STORYBOOK=1`.

Per-group commands (developer and reviewer):

```bash
pnpm exec eslint src/lux/components/<level>/<name> tests/storybook/<name>.spec.mjs
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/<name>.spec.mjs
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/all-stories.spec.mjs -g "components-<level>-<name>--"
PW_REUSE_STORYBOOK=1 pnpm exec playwright test -c playwright.visual.config.mjs -g "components-<level>-<name>--"
# screenshots: visual-results/<story-id>/<width>-<theme>.png
```

Loop per group: developer → reviewer → developer fixes every finding → reviewer re-reviews → … until the reviewer returns `CLEAN` (zero findings of any severity). After 5 rounds without `CLEAN` the orchestrator resolves the remaining findings itself. Then the orchestrator re-runs the group commands, and commits the group (`git add <group files>`; message `Add <group name> components`).

Ordering inside waves: Wave 1 groups run in parallel. Wave 2: G4 first (its `help-popover`, `overlay-panel` and `view-state` are used by G5–G9), then G5–G9 in parallel. Wave 3: G10 first (`data-table` is used in G11/G18+ stories), then G11–G17 in parallel. Wave 4: G18–G21 in parallel. At most 5 developer agents run at once.

Wave gate (after all groups of a wave are committed): `pnpm lint`, `pnpm run test:unit`, `PW_REUSE_STORYBOOK=1 pnpm run test:stories`, `PW_REUSE_STORYBOOK=1 pnpm run test:visual` all green; the orchestrator opens a sample of screenshots (every template, one per group) and checks them against the boards.

### Developer brief (template)

> You are implementing group **<G>** of `docs/superpowers/plans/2026-12-19-dashboard-component-library.md`. Read, in order: the plan's *Global Constraints*, *Decisions*, *Review Focus* and your group task; `docs/components/conventions.md` (conventions; canonical example `src/lux/components/atoms/status-badge/`); `.claude/skills/aiux-storybook-testing/SKILL.md`; the design board regions cited in your task. Before writing UI, invoke the `ui-discovery`, `responsive-design`, `accessibility` and `internationalization` skills, and read the reference of every packaged component your task names. Create only the files listed in your task. Run the per-group commands until all pass, then open your screenshots (Read the PNGs) at 320/768 in light and dark and fix anything that does not match the board. Do not commit. Reply with: files created, commands run with pass counts, and anything you could not do.

### Reviewer brief (template)

> You are reviewing group **<G>** of `docs/superpowers/plans/2026-12-19-dashboard-component-library.md` (read Global Constraints, Decisions, Review Focus and the group task) against `docs/components/conventions.md`, `.claude/skills/aiux-storybook-testing/SKILL.md`, and the `accessibility`, `internationalization` and `responsive-design` skills. Review the component code, the stories file and the Playwright spec for every component in the group: API matches the task exactly (names, types, defaults, events); every required story exists and renders the described state; every listed spec test exists and asserts the behaviour (not just visibility); Review Focus items 1–4 are covered; no hardcoded strings or colours; ARIA pattern correct; keyboard and focus behaviour correct. Run the per-group commands yourself. Open every screenshot of the group's stories (Read the PNGs) and compare with the cited board regions: layout, spacing, hierarchy, truncation, dark mode. Report findings as `[blocker|major|minor] file:line — problem — expected`. Reply `CLEAN` only if there are no findings. Do not edit files.

---

## Task 0: Foundation (orchestrator)

**Files:**
- Modify: `.storybook/preview.js` (theme global + decorator), `.storybook/aiux-vite.mjs` (alias `@playbook/story`), `package.json` (script `test:visual`), `aiux.json` + `.nowpackignore` (exclude `**/fixtures/**`), `eslint.config.mjs` (only if `docs/` needs ignoring), `.gitignore` (keep `tmp/`)
- Create: `.storybook/story-helpers.mjs`, `playwright.visual.config.mjs`, `tests/visual/visual.spec.mjs`, `src/lux/components/shared/{dataviz,format,chart-math,events,highlight}.js`, `src/lux/components/shared/{format,chart-math,highlight}.test.js`, `docs/components/conventions.md`, `src/lux/components/fixtures/.gitkeep`

**Interfaces (Produces):**
- `@playbook/story`: `attr(value): string` (escape `& " <`), `json(value): string` (`attr(JSON.stringify(value))`), `THEMES = ['light','dark']`.
- Storybook global `theme` (`light|dark`, toolbar), decorator stamps `data-theme` on `<html>` and `<body>` (the runtime scopes tokens to both). URL: `&globals=theme:dark`.
- `shared/dataviz.js`: `export const datavizTokens` (Lit `css` declaring the `--dbp-*` tokens on `:host` with `light-dark(<light>, <dark>)` values from `docs/design/canvas/lux.css` lines 40–100; status tokens get dark values = light values), `SERIES = ['var(--dbp-series-1)', … 8]`, `SEQ = {250…650}`, `TONES = ['success','warning','serious','error','info','neutral','primary']`, `toneVar(tone): string`.
- `shared/format.js`: `formatValue(value, format = 'number', {locale, currency = 'USD', digits} = {}): string` with formats `number | integer | percent` (0–1 fraction) `| points` ("0.6 pt") `| currency | compact | duration` (ms → `182 ms`, `6.8 s`, `1m 04s`) `| date | datetime | time` (ISO) ; `resolveLocale(): string|undefined` (same normalisation as `widgets/status-card`); one cached `Intl` formatter per locale+options.
- `shared/chart-math.js`: `extent(values)`, `linearScale([d0,d1],[r0,r1]) → fn` (zero-width domain maps to the range midpoint), `niceTicks(max, count = 4) → number[]`, `linePath(values, {width, height, pad}) → string`, `areaPath(values, {width, height, pad}) → string`, `clampPct(value, total) → number` (0 when total ≤ 0). All return finite numbers for any input.
- `shared/events.js`: `emit(host, name, detail = {}) → boolean`.
- `shared/highlight.js`: `splitHighlight(text, query) → [{text, hit}]` (case-insensitive, first occurrence, query trimmed, max 200 chars).

- [ ] **Step 1: Write failing unit tests** — `format.test.js`: `formatValue(1822,'number','en-US')==='1,822'`, `formatValue(0.342,'percent')==='34.2%'`, `formatValue(6800,'duration')==='6.8 s'`, `formatValue(64000,'duration')==='1m 04s'`, `formatValue(182,'duration')==='182 ms'`, `formatValue(null)==='—'`, `formatValue(NaN)==='—'`, `formatValue(3100000,'compact')==='3.1M'`, `formatValue(0.6,'points')==='0.6 pt'`. `chart-math.test.js`: `linePath([], …)===''`, `linePath([5], …)` and `linePath([3,3,3], …)` contain no `NaN`, `clampPct(5,0)===0`, `niceTicks(140)` deep-equals `[0,35,70,105,140]`, `niceTicks(0)` deep-equals `[0]`. `highlight.test.js`: `splitHighlight('Task timeout after', 'TIMEOUT')` deep-equals `[{text:'Task ',hit:false},{text:'timeout',hit:true},{text:' after',hit:false}]`; empty query returns one non-hit part.
- [ ] **Step 2:** `pnpm run test:unit` → the new tests FAIL (modules missing).
- [ ] **Step 3:** Implement the five shared modules with the signatures above.
- [ ] **Step 4:** Theme global + decorator + `@playbook/story` alias; `playwright.visual.config.mjs` (testDir `tests/visual`, same webServer and port handling as `playwright.config.mjs`, `outputDir: 'test-results/visual-run'`); `tests/visual/visual.spec.mjs`: for every story from `storiesFromFiles()` whose title starts with `Components/`, for widths `[320, 768, 1280]` (templates: `[390, 696, 1024, 1366]`) × themes `light, dark`: open `iframe.html?id=<id>&viewMode=story&globals=theme:<theme>`, wait for render, assert `document.documentElement.scrollWidth <= window.innerWidth`, save a full-page screenshot to `visual-results/<id>/<width>-<theme>.png`; in dark at the widest width run axe (`withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa'])`, include `#storybook-root`) and expect no violations. Script `"test:visual": "playwright test -c playwright.visual.config.mjs"`. `test:visual` is not part of `pnpm test`.
- [ ] **Step 5:** `docs/components/conventions.md` (authoring reference: levels, harness rules, icon map, spec helpers) + a "Component Library" section in root `AGENTS.md`; `tests/storybook/support/components.mjs` (`setProps`, `expectNoOverflow`, `expectFiniteSvg`, `tabTo`, `captureEvents`); the canonical example `status-badge` (component, stories, spec), built here and reviewed with group G1. Storybook serves `/aiux/assets/core/icons` from the package (the icon directive needs it).
- [ ] **Step 6:** `pnpm run test:unit` PASS; `pnpm lint` PASS; `PW_REUSE_STORYBOOK=0 pnpm run test:stories` PASS (43 existing tests + theme spec unaffected); add a temporary story, confirm `pnpm run test:visual -g <id>` writes 6 PNGs and the dark PNG is dark, then delete the temporary story.
- [ ] **Step 7: Commit** `docs/design/canvas`, this plan, Task 0 files, `.gitignore` — message `Add component library foundation, design canvas and plan`.

---

## Wave 1 — Atoms

### Task 1 (G1): Status & identity atoms — `aiux-badge`, `aiux-status`, `aiux-avatar`

Boards: Components §3 badges, Overview R1/R5, Records R4, RecordDetail tree/kind map, Feed R3, Leaderboard health map, Logs levels.

| Component | Properties (type = default) | Renders / behaviour | Events |
|---|---|---|---|
| `status-badge` (built in Task 0 as the canonical example; review only) | `tone` (String = `'neutral'`; `TONES`), `label` (String = `''`), `size` (`xs\|sm\|md\|lg` = `'sm'`), `dot` (Boolean = false), `icon` (String = `''`), `href` (String = `''`), `tooltip` (String = `''`) | `span.aiux-badge.aiux-badge-<tone>` (soft style for neutral), optional `span.aiux-status` dot or `icon()`; with `href` renders `a` (focusable, underline on hover). Label always visible. | — |
| `status-dot` | `tone` (= `'neutral'`), `label` (= `''`) | `span.aiux-status.aiux-status-<tone>` + `span.sr-only` label | — |
| `kind-chip` | `kind` (`PLAN\|RUN\|STEP\|TOOL\|LLM\|GROUP` = `'STEP'`), `label` (= `''`, defaults to `kind`) | 10px caps chip, colour map from RecordDetail `K` (soft bg + strong text tokens) | — |
| `delta-indicator` | `value` (Number = null), `format` (= `'percent'`), `valueText` (= `''`), `direction` (`up\|down\|flat` = `'flat'`), `sentiment` (`good\|bad\|neutral` = `'neutral'`), `comparison` (= `''`) | arrow icon by `direction`, colour by `sentiment` (good=success, bad=error, neutral=tertiary), `sr-only` "Up"/"Down"/"No change", `title` = `comparison` | — |
| `avatar` | `name` (= `''`), `size` (`sm\|md\|lg` = `'md'`: 26/32/40 px), `src` (= `''`) | `.aiux-avatar` with up to 2 initials from `name`; `img alt=""` when `src`; `aria-hidden` (name is shown elsewhere) unless `label` (String = `''`) is set | — |

Stories per component: `Default`, one story per tone/kind/direction/size worth showing (one root element per story — no galleries), `LongText`. Empty label/name is tested in the spec with `setProps` (a story with no visible text fails the smoke test). `delta-indicator` adds `EdgeValues` (0, negative, 1e7, null).

Spec tests (one `test` each):
- `status-badge`: label text visible for every tone; `AsLink` is a link with the href and is focusable with Tab; dot is decorative; `LongText` reflows at 320.
- `status-dot`: accessible text equals label; no visible text.
- `kind-chip`: renders kind text for all six kinds; unknown kind falls back to `STEP` styling with the given text.
- `delta-indicator`: colour class follows `sentiment`, not `direction` (`direction=down sentiment=good` has the success class); sr-only text matches direction; `title` = comparison; null value renders `—`.
- `avatar`: initials "OU" for "OneCX User018"; one initial for a single word; empty name renders no text and no error.

### Task 2 (G2): Micro visualisations — SVG

Boards: Overview R2 sparklines/R3 health, Components §4–5 (KPI B–F, share bar), Leaderboard row trend, Overview R4 share bars, §3 C1/C4/C5/C7/C12 of the inventory (in the board scripts).

| Component | Properties | Renders / behaviour |
|---|---|---|
| `sparkline` | `values` (Array = []), `tone` (String = `'series-1'`; `series-1…8\|critical\|muted`), `area` (Boolean = false), `label` (String = `''`; empty ⇒ decorative `aria-hidden`) | SVG `viewBox 0 0 120 32`, `preserveAspectRatio="none"`, 2px non-scaling stroke, area fill at .12 opacity; `role="img"` + `aria-label` when labelled; empty values ⇒ nothing drawn but host keeps size. Size from CSS (`width:100%;height:2.25rem` default; `--dbp-sparkline-height`). |
| `progress-meter` | `value` (Number = 0), `max` (Number = 100), `target` (Number = null), `tone` (= `'primary'`; tone or `series-n`), `size` (`sm\|md` = `'md'`), `label` (= `''`), `valueText` (= `''`) | `<progress class="aiux-progress">` coloured by tone + absolutely positioned target tick with `sr-only` "Target {0}"; accessible name = label; value clamped to [0,max]. |
| `score-ring` | `value` (Number = 0, 0–100), `size` (`sm\|lg` = `'lg'`: 88/148 px), `tone` (= `'good'`; status tone), `label` (= `''`), `caption` (= `''`) | SVG ring (track base-300, value stroke, round cap), centre value + caption; `role="img"` `aria-label` = `label` or "{0} out of 100". |
| `status-tracker` | `segments` (Array = [] of `{tone, title}`), `label` (= `''`), `valueText` (= `''`) | equal flex segments 28px tall, radius 3, `title` per segment; `role="img"` + `aria-label` summary (label + valueText). |
| `share-bar` | `segments` (Array = [] of `{label, value, color?}`; colour defaults to `SERIES[i]`), `total` (Number = null ⇒ sum), `size` (`sm\|md\|lg\|xl` = `'md'`: 12/16/20/28 px), `label` (= `''`) | `.viz-bar-track`-style flex track with 2px gaps; widths = value/total (remainder stays empty track); `title` per segment "{label} {pct}"; `role="img"` + `aria-label` listing every segment. Total 0 ⇒ empty track. |

Stories: `Default`, `Empty`, `EdgeValues` (single point/all equal/zero total/negative/huge), `LongText` (long labels), plus `sparkline`: `Area`, `Decorative`; `progress-meter`: `WithTarget`, `Small`; `score-ring`: `Small`, `Warning`; `share-bar`: `Remainder`, `ExtraLarge`.

Spec tests: no `NaN|Infinity` in any `d`, `width`, `x`, `stroke-dasharray` attribute for every `EdgeValues` story (Review Focus 2); accessible name present when labelled and `aria-hidden` when decorative; `progress-meter` clamps 150/100 to full and announces target; `share-bar` `aria-label` lists all segment labels and widths sum ≤ 100%; `score-ring` aria-label default "82 out of 100"; reflow at 320.

### Task 3 (G3): Control atoms — `aiux-btn`, `aiux-pill`

Boards: Components §3 controls, Leaderboard R5 chips, Records R4 pills, FiltersMobile, Filters C/F.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `icon-button` | `icon` (= `''`), `label` (= `''`, required: `aria-label` + `title`), `variant` (`ghost\|ghost-error\|default\|soft\|primary\|error` = `'ghost'`; ghost-error = ghost button in error colour for destructive row actions), `size` (`xs\|sm\|md` = `'sm'`), `href` (= `''`), `disabled` (Boolean = false), `pressed` (Boolean = null ⇒ no `aria-pressed`), `expanded` (Boolean = null ⇒ no `aria-expanded`), `haspopup` (= `''`), `showLabel` (Boolean = false, attr `show-label`: renders the label as visible text next to the icon; stories use it so the smoke test sees text) | square `aiux-btn aiux-btn-square`; renders `a` when `href`; `aria-disabled` + no activation when disabled (stays focusable); 44px under 40rem container | `dbp-icon-button:click` `{}` (not fired when disabled) |
| `toggle-pill` | `label` (= `''`), `count` (Number = null), `pressed` (Boolean = false), `value` (= `''`), `role-mode` (`toggle\|radio` = `'toggle'`) | `button.aiux-pill` with `aria-pressed` (toggle) or `role="radio" aria-checked` (radio); count in `.pill-count` with sr-only "{0} results"; 44px under 40rem | `dbp-toggle-pill:toggle` `{value, pressed}` |
| `removable-pill` | `label` (= `''`), `value` (= `''`), `locked` (Boolean = false) | `span.aiux-pill.aiux-pill-dismiss` + remove `button` (`aria-label` "Remove filter {0}", ≥24px, 44px under 40rem); locked ⇒ lock icon with text alternative, no button | `dbp-removable-pill:remove` `{value}` |

Stories: `Default`, `States` (pressed/disabled/expanded as applicable), `Sizes`, `LongText`, `Empty`; `toggle-pill`: `WithCount`, `Radio`; `removable-pill`: `Locked`.

Spec tests: Enter and Space activate and fire the event once; disabled `icon-button` fires nothing and stays focusable; `aria-pressed` flips only through the host property (component is controlled: event fires, `pressed` unchanged until the host sets it); remove button accessible name includes the label; locked pill has no button; target ≥44px tall at width 320 (`boundingBox().height >= 44`).

---

## Wave 2 — Molecules

### Task 4 (G4): Surfaces & page chrome — `aiux-card`, `aiux-breadcrumbs`, popover, empty state

Boards: every page header (R1), Components §6 view states and §7 overlays, inventory §2 "Card header".

| Component | Properties | Behaviour | Events / slots |
|---|---|---|---|
| `section-card` | `heading` (= `''`), `headingLevel` (Number = 2, attr `heading-level`), `description` (= `''`), `state` (`ready\|loading\|empty\|error\|stale\|partial\|preparing\|no-access` = `'ready'`), `stateMessage` (= `''`), `accent` (tone, default `''` = no accent; a tone draws a 3px top border in `markTone(tone)`), `dashed` (Boolean), `compact` (Boolean) | `section.aiux-card` with `aria-labelledby` header; non-ready states render `view-state` in the body (stale/partial render above the default slot, keeping content) | slots: default, `actions`, `badge`, `footer`; re-emits `dbp-view-state:action` |
| `page-header` | `eyebrow` (= `''`), `breadcrumbs` (Array = [] of `{label, href}`), `heading` (= `''`), `lead` (= `''`), `caption` (= `''`) | eyebrow **or** breadcrumbs (breadcrumbs win); `h1`; slots `badges` (inline after title) and `actions` (right; stacks full-width below 40rem) | slots `badges`, `actions` |
| `breadcrumbs` | `items` (Array = [] of `{label, href?, id?}`), `label` (= `''` ⇒ "Breadcrumb") | `nav` with the board's hand-drawn "/" separators (the platform `aiux-breadcrumbs` class would add a second separator); last item `aria-current="page"`; items without href but with id render buttons | `dbp-breadcrumbs:select` `{id}` |
| `help-popover` | `heading` (= `''`), `body` (= `''`), `linkLabel` (= `''`), `href` (= `''`), `triggerLabel` (= `''`, required), `size` (`xs\|sm` = `'xs'`) | `icon-button` (help icon) anchored packaged `aiux-sn-popover`; Escape/outside close, focus returns to trigger | `dbp-help-popover:open`/`:close` |
| `view-state` | `state` (as `section-card`), `heading` (= `''`), `body` (= `''`), `actionLabel` (= `''`), `progress` (Number = null) | loading: 3 `.aiux-skeleton` lines + `role="status"` sr text "Loading"; empty: packaged `aiux-empty-state-content` (icon `search`) + optional action button; no-access: DaisyUI markup per the board (lock disc + text) — the packaged empty state keeps its text in its own shadow root, which the smoke test's visible-text check cannot see when there is no slotted action; error: `aiux-alert-message` type error (`role="alert"`) + Retry; preparing: info alert + `progress-meter`; stale: `status-badge` warning + dot; partial: warning alert | `dbp-view-state:action` `{state}` |
| `overlay-panel` | `open` (Boolean = false), `placement` (`end\|bottom\|center\|auto` = `'auto'` ⇒ bottom below 40rem viewport else end), `heading` (= `''`), `description` (= `''`), `closeLabel` (= `''` ⇒ "Close") | native `<dialog>` `showModal()`, scrim click and Escape request close, `FocusTrapController`, focus first focusable on open and the previously focused element on close; drawer `min(520px,100%)`, sheet max-height 88% with grip, radius 20 top; `aria-labelledby` heading | `dbp-overlay-panel:close` `{reason: 'escape'\|'scrim'\|'button'}` (host sets `open=false`); slots default, `header-extra`, `footer` |
| `confirm-dialog` | `open` (Boolean), `heading`, `message`, `confirmLabel` (= `''` ⇒ "Delete"), `cancelLabel` (= `''` ⇒ "Cancel"), `tone` (`danger\|primary` = `'danger'`) | packaged `aiux-dialog` (modal, `size="sm"`), `role="alertdialog"` semantics per its reference; initial focus on Cancel | `dbp-confirm-dialog:confirm`, `dbp-confirm-dialog:cancel` |

Stories: each `Default`, `LongText`, `Empty`; `section-card`: `WithActions`, every `state` value as its own story; `page-header`: `WithBreadcrumbs`, `WithBadgesAndActions`; `view-state`: one story per state; `overlay-panel`: `Drawer`, `Sheet`, `Center`, `WithFooter` (stories set `open`); `confirm-dialog`: `Open`.

Spec tests: heading levels; `section-card` stale keeps slotted content visible and shows the badge; `view-state` error Retry fires the event and the alert has `role="alert"`; breadcrumbs `aria-current`; help popover opens on Enter, closes on Escape and returns focus; `overlay-panel` Escape and scrim fire `close` with the reason, Tab stays inside, focus returns to the opener (story renders an opener button); sheet placement at width 390, drawer at 1280; `confirm-dialog` focuses Cancel first, confirm fires once.

### Task 5 (G5): Stat molecules — `aiux-stat`, `aiux-card`

Boards: Overview R2, Analytics Engagement + Flow 1 rate cards + topic selector, Leaderboard R4 KPI strip, Logs R2 level cards + telemetry, RecordDetail R3 stats, Components §4 KPI variants A–F.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `kpi-tile` | `label`, `value` (String\|Number), `format` (= `'number'`), `valueText`, `valueTone` (tone = `''`), `delta` (Object = null: `{value, format, valueText, direction, sentiment, comparison}`), `sub`, `link` (Object = null: `{label, href}`), `help` (Object = null: `{heading, body, linkLabel, href}`), `visual` (`none\|sparkline\|target\|score\|tracker\|comparison` = `'none'`), `trend` (Array), `trendTone`, `target` (Object: `{value, max, target, label, valueText}`), `score` (Object: `{value, caption}`), `segments` (Array), `comparison` (Object: `{current, previous, currentLabel, previousLabel, format}`), `accent` (tone = `''`), `size` (`default\|compact` = `'default'`), `state` (`ready\|loading\|error` = `'ready'`) | `article.aiux-card` with `h2.aiux-stat-title` (truncate + title), value, `delta-indicator`, visual atom by `visual`, footer sub + link; compact = Leaderboard strip (24px value); accent = Analytics rate card top border; loading = skeleton; error = "—" + sr text "Unavailable" | `dbp-kpi-tile:link` `{href}` (link stays a real `a`) |
| `toggle-card` | `label`, `count` (Number), `format`, `tone` (dot tone, = `''`), `eyebrow`, `unit`, `pressed` (Boolean), `value` | whole card is a `button[aria-pressed]`; pressed = primary border + ring + soft bg; variants derive from props (dot+label+count = Logs; eyebrow+name+value+unit = Analytics topic) | `dbp-toggle-card:toggle` `{value, pressed}` |
| `label-value-list` | `items` (Array of `{label, value, format?, valueText?, tone?, mono?, title?}`), `layout` (`grid\|stack\|inline` = `'grid'`), `columns` (Number = 6) | `dl` with `dt/dd`; grid uses container variants (6 → 3 → 2 columns); mono and tone per item; truncation with title | — |

Stories: `kpi-tile`: one per visual (`Delta`, `Sparkline`, `Target`, `Score`, `Tracker`, `Comparison`), `Plain`, `Compact`, `Accent`, `WithHelp`, `Loading`, `Error`, `Empty`, `EdgeValues`, `LongText`; `toggle-card`: `Level`, `Topic`, `Pressed`, `EdgeValues` (0 count), `LongText`; `label-value-list`: `Grid`, `Stack`, `Inline`, `Empty`, `LongText`.

Spec tests: every visual renders its atom; delta sentiment class independent of direction; help opens popover; link href; loading has `aria-busy`; `toggle-card` Space toggles and fires once, `aria-pressed` reflects property; `label-value-list` uses `dt/dd` pairs, columns collapse to 2 at 320; Review Focus 1–3 tests.

### Task 6 (G6): Form fields — `aiux-input`, `aiux-select`, `aiux-textarea`, `aiux-tabs-box`, `aiux-join`

Boards: Components §3 inputs/toggle, Records R2, Admin R5 form, Analytics/Logs search, Records density, Leaderboard data source, Feed Cards/Table, RecordDetail trace ID bar.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `search-field` | `label` (required), `labelHidden` (Boolean = true), `value`, `placeholder`, `debounce` (Number = 0 ms), `maxlength` (Number = 200), `size` (`sm\|md` = `'sm'`) | `label.aiux-input` with search icon, clear button when non-empty ("Clear search"), Escape clears | `dbp-search-field:input` `{value}` (debounced), `:clear` |
| `text-field` | `label`, `name`, `value`, `type` (`text\|email\|url` = `'text'`), `multiline` (Boolean), `rows` (= 3), `required`, `placeholder`, `hint`, `error`, `mono`, `size` | `aiux-input`/`aiux-textarea`; required marker `*` + `aria-required`; error ⇒ `aiux-input-error`, `aria-invalid`, `aria-describedby` hint/error, `aiux-validator-hint` | `dbp-text-field:input` `{name, value}`, `:change` |
| `select-field` | `label`, `name`, `value`, `options` (Array of `{value, label, disabled?}`), `placeholder`, `required`, `hint`, `error`, `info` (String ⇒ help-popover in label), `disabled`, `size` | native `select.aiux-select`, same error/hint wiring | `dbp-select-field:change` `{name, value}` |
| `segmented-control` | `label` (required, group `aria-label`), `options` (Array of `{value, label, icon?, count?}`), `value`, `look` (`box\|join` = `'box'`), `size` (`xs\|sm\|md` = `'sm'`), `iconOnly` (Boolean) | `role="group"`, buttons with `aria-pressed`, exactly one pressed; icon-only buttons get `aria-label` + `title`; box = `aiux-tabs aiux-tabs-box`, join = `aiux-join` of `aiux-btn` | `dbp-segmented-control:change` `{value}` (not fired for the already-pressed option) |
| `id-lookup` | `label` (sr-only), `badge` (= `'ID'`), `value`, `submitLabel` (= `''` ⇒ "Trace"), `formLabel` (attr `form-label`, = `''` ⇒ "Trace a conversation"; form landmark name, distinct from the input label) | form: badge + mono borderless input + primary sm submit; Enter submits | `dbp-id-lookup:submit` `{value}` (trimmed; not fired when empty) |

Stories: each `Default`, `Empty`, `LongText`; text/select: `Required`, `WithError`, `WithHint`, `Disabled`; `text-field`: `Multiline`, `Mono`; `select-field`: `WithInfo`; `segmented-control`: `Box`, `Join`, `IconOnly`, `WithCounts`; `search-field`: `WithValue`.

Spec tests: label association (`getByLabel`), error wiring (`aria-invalid`, described by error text), Escape clears search and fires `:clear`, debounce fires once after typing 5 chars (use `debounce=300`, `page.clock`), segmented arrow-free Tab order and Space activation, no event for already-pressed option, `id-lookup` Enter submits trimmed value and ignores empty, 44px targets at 320.

### Task 7 (G7): Pickers — popover-based

Boards: Filters D (multi-select) + FiltersMobile 3, Feed R2 combobox, Admin R5 cascade + intents tag input.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `multi-select` | `label` (required), `options` (Array of `{value, label, count?}`), `value` (Array), `allLabel` (= `''` ⇒ "All"), `searchable` (Boolean = true), `size` | trigger `button.aiux-select` (`aria-haspopup="listbox"`, `aria-expanded`) showing "All"/single label/"{0} selected"; packaged `aiux-sn-popover` with search, checkbox list (counts), "Clear all", "Done"; draft until Done; Escape discards and returns focus; below 40rem container the popover becomes an `overlay-panel` sheet | `dbp-multi-select:change` `{value}` on Done only |
| `combobox` | `label`, `options` (Array of `{value, label, description?, avatar?}`), `value`, `minChars` (Number = 2, attr `min-chars`), `placeholder`, `noMatchText` (= `''` ⇒ 'No matches for "{0}"') | APG combobox with listbox popup: `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant`; filters on label/description; ArrowDown/Up (clamped), Enter picks, Escape closes; avatar via `avatar` atom | `dbp-combobox:select` `{value}` |
| `cascade-select` | `levels` (Array of `{name, label, placeholder}`), `tree` (Object: nested `{key: {key: [leaf]}}` as Admin `TAX`), `value` (Array), `hint`, `required` (Boolean), `error` (String; wires aria-invalid/aria-describedby on the first empty level) | one `select-field` per level; child disabled until parent chosen; parent change clears children | `dbp-cascade-select:change` `{value}` |
| `tag-input` | `label`, `value` (Array of strings), `suggestions` (Array), `placeholder`, `max` (Number = 0 ⇒ unlimited), `required` (Boolean), `error` (String), `hint` (String) — same aria wiring as `text-field` | chips (`status-badge` primary) with remove buttons ≥24px; inline input filters suggestions (listbox like combobox); Backspace on empty input focuses last chip's remove; Enter adds the active suggestion | `dbp-tag-input:change` `{value}` |

Stories: each `Default`, `Empty`, `LongText`; `multi-select`: `Open` (play sets open), `Selected`, `NoSearch`; `combobox`: `NoMatch`, `WithValue`; `cascade-select`: `Partial`, `Complete`; `tag-input`: `WithSuggestions`, `AtMax`.

Spec tests: full keyboard flows (open with Enter/ArrowDown, move, Enter, Escape returns focus), `aria-activedescendant` tracks the active option, Done emits once with the selection while Escape emits nothing, cascade clears children, tag removal keeps focus on the next chip or the input, multi-select at width 390 opens as sheet.

### Task 8 (G8): Chart molecules

Boards: Components §5 (bar list, funnel, histogram, share bar legend), Overview R4 Top agents, Leaderboard R4 signal funnel + drawer, Analytics topic funnels; inventory C6/C8/C9.

| Component | Properties | Behaviour |
|---|---|---|
| `chart-legend` | `items` (Array of `{label, color?, valueText?, dashed?}`), `layout` (`inline\|grid\|table` = `'inline'`), `label` (= `''`) | swatches 10×10 radius 3 (dashed line swatch when `dashed`), text in text tokens; table layout = `aiux-table aiux-table-sm` with swatch + label + values |
| `bar-list` | `items` (Array of `{label, value, valueText?, href?}`), `format`, `ranked` (Boolean), `barSize` (`sm\|md` = `'md'`: 6/8 px), `tone` (= `'series-1'`), `label` | `ol` (ranked) / `ul`; label, value, track base-300 with fill value/max; links when href |
| `funnel-chart` | `steps` (Array of `{label, value, valueText?, stepText?, color?}`), `format`, `layout` (`stacked\|grid` = `'stacked'`), `colorMode` (`sequential\|single` = `'sequential'`), `barSize` (`sm\|md\|lg` = 14/18/26 px), `showDrop` (Boolean), `base` (`first\|previous` = `'first'`), `label` | widths relative to first step (min 1%), sequential `--dbp-seq-650…350`, drop annotation "↓ {0} did not continue"; `role="img"` summary + visually hidden `table` with exact values |
| `histogram` | `bins` (Array of `{label, value, title?}`), `format` (= `'percent'`), `height` (Number = 96), `tone`, `label`, `caption` | vertical bars radius 4 top, axis line, `title` per bar, sr-only table fallback |

Stories: each `Default`, `Empty`, `EdgeValues`, `LongText`; `chart-legend`: `Grid`, `Table`, `Dashed`; `bar-list`: `Ranked`, `WithLinks`; `funnel-chart`: `Grid`, `Single`, `WithDrop`; `histogram`: `AllZero`.

Spec tests: Review Focus 2 (no NaN), sr-only tables contain every value, bar widths proportional (first step 100%), legend text never uses series colour (computed `color` equals text token), reflow at 320.

### Task 9 (G9): Lists & navigation molecules

Boards: Overview R5 (attention + recent), Leaderboard widget changes + mobile list, Records/Admin/Logs mobile lists + pagination, Feed R3 user tiles.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `activity-list` | `items` (Array of `{id, title, href?, meta?, time?, badge?: {tone, label}, icon?: {name, tone}, action?: {label, href?, id?}, date?}`), `variant` (`attention\|recent\|timeline` = `'recent'`), `label`, `emptyText` | rows with border-top; attention = 30px tone icon tile + title + caption + action button; recent = linked title (truncate) + meta + badge + time; timeline = 48px date column; empty ⇒ `view-state` empty | `dbp-activity-list:action` `{id}` |
| `record-list` | `items` (Array of `{id, title, href?, lines?: [String], tone?, badge?: {tone,label}, time?, stats?: [{label, valueText}], trend?: [Number]}`), `leading` (`dot\|badge\|none` = `'none'`), `trailing` (`chevron\|action\|none` = `'chevron'`), `actionLabel`, `highlight` (String = `''` ⇒ `<mark>` via `splitHighlight`), `label` | `ul` of full-row links/buttons (44px+), title clamp-2, meta lines, optional mini stats + sparkline (Leaderboard mobile) | `dbp-record-list:select` `{id}`, `:action` `{id}` |
| `pagination` | `page` (Number = 1), `pageCount` (Number = 1), `pageSize` (Number = 25), `pageSizes` (Array = []), `mode` (`numbered\|simple` = `'numbered'`; simple = First/Prev/Next/Last without page numbers), `summary` (String = `''` ⇒ "Page {0} of {1}") | `nav aria-label="Pagination"`; `aiux-join`; first/prev/next/last with `aria-disabled` at bounds; numbered shows ≤5 pages with `aria-current="page"`; below 40rem only prev/current/next; rows-per-page as a native labelled `select.aiux-select-sm` (matches the Records board's inline label) when `pageSizes` | `dbp-pagination:page-change` `{page}`, `:page-size-change` `{pageSize}` |
| `user-tile` | `name`, `email`, `lastSeen` (ISO), `actionLabel` (= `''` ⇒ "View feed"), `value` | bordered box: `avatar` lg, name, email caption, clock + last seen (`formatValue(…,'datetime')`), soft sm button with `aria-label` "Preview feed for {0}" | `dbp-user-tile:select` `{value}` |

Stories: each `Default`, `Empty`, `LongText`; `activity-list`: `Attention`, `Recent`, `Timeline`; `record-list`: `WithDots`, `WithBadges`, `WithStats`, `Highlighted`, `WithAction`; `pagination`: `FirstPage`, `LastPage`, `Simple`, `WithPageSize`, `SinglePage`.

Spec tests: activity action fires with id and is keyboard operable; recent row is a link with href; record-list `<mark>` wraps only the first match; pagination disabled buttons do not emit and stay focusable, `aria-current`, page-size change emits, narrow layout shows 3 controls at 320; user-tile accessible name.

---

## Wave 3 — Organisms

### Task 10 (G10): `data-table`

Boards: Leaderboard R5, Records R4, Admin R4, Logs R3, Analytics Agents/Tools/sources, Feed table view; inventory §2 sortable header + mobile list rows.

**Properties:** `columns` (Array of `{key, label, type: 'text'|'number'|'badge'|'link'|'mono'|'datetime'|'trend'|'actions', format?, sortable?, align?, width?, truncate?: Number(px), hideBelow?: 'tablet'|'desktop', rowHeader?: Boolean, badgeMap?: {[value]: {tone, label}}, linkKey?, captionKey?, badgeKey?: String (link/text column: renders `badgeMap[row[badgeKey]]` as a small status-badge after the title), firstDir?: 'asc'|'desc' (overrides the first-click rule)}`), `rows` (Array of objects; `id` required), `sort` (Object = null `{key, dir}`), `sortMode` (`client|server` = `'client'`), `selectable` (Boolean), `selectedId` (= `''`), `density` (`comfortable|compact` = `'comfortable'`), `zebra` (Boolean), `caption` (required, sr-only), `footer` (Object = null: totals row keyed like rows), `rowActions` (Array of `{id, label, icon, tone?}`), `highlight` (String), `mobileLayout` (`scroll|list` = `'scroll'`), `mobileList` (Object: `{titleKey, lineKeys, leading, badgeKey, trailing, statsKeys, trendKey}`), `minWidth` (Number = 760), `emptyHeading`, `emptyBody`, `emptyActionLabel`, `state` (`ready|loading|error` = `'ready'`).

**Behaviour:** `table.aiux-table` (+ `aiux-table-sm` compact, `aiux-table-zebra`) inside scroll region (`role="region"`, `tabindex="0"`, `aria-labelledby` caption); sortable `th[aria-sort]` with `button` + `aria-hidden` indicator (↕ ↓ ↑), first-click rule from *Decisions*; client sort numeric-aware with nulls last; selectable rows: row's first cell is a button with `aria-expanded`/`aria-pressed` per selection, whole row click selects, `tr.is-selected`; row actions as `icon-button`s with labels "{action} {row label}"; `<mark>` highlight in text cells; `hideBelow` columns hidden via container queries; `mobileLayout="list"` swaps to `record-list` below 40rem; empty ⇒ `view-state` with action; loading ⇒ skeleton rows; `tfoot` totals.

**Events:** `dbp-data-table:sort-change` `{key, dir}`, `:row-select` `{id}`, `:row-action` `{id, action}`, `:empty-action`, `:retry` (error state; the inner `dbp-view-state:action` is stopped so hosts see one event).

Stories: `Default` (Records rows), `Leaderboard` (badges + trend + selection), `Admin` (row actions, all sortable), `Logs` (mono + highlight), `Compact`, `Zebra`, `WithFooter`, `MobileList` (rendered at 390 by visual suite), `Empty`, `Loading`, `Error`, `EdgeValues` (nulls, huge numbers), `LongText`, `ServerSort`.

Spec tests: header click cycles per first-click rule and updates `aria-sort`; client sort orders numbers numerically with nulls last; server mode emits and does not reorder; Enter on sort button sorts; row selection by click and Enter emits `row-select` and marks `is-selected`; row action fires `{id, action}` with accessible name; highlight marks first match only; scroll region focusable with accessible name; at 390 `MobileList` renders list items and no table; empty action emits; footer row present.

### Task 11 (G11): Charts with axes & the chart card

Boards: Overview R3 "Agent runs per day" (C2), Components §5 stacked bars (C10) and heatmap (C11).

| Component | Properties | Behaviour |
|---|---|---|
| `trend-chart` | `dates` (Array of ISO), `series` (Array of `{label, values, tone, area?}`), `average` (Boolean = false ⇒ dashed avg of series 0), `strip` (Object = null `{label, values, tone, valueLabel}` ⇒ failure mini-bar row), `format`, `yTicks` (Number = 4), `xLabelCount` (Number = 5), `label` | SVG plot + HTML y labels (`niceTicks`), gridlines `--dbp-viz-grid`, area .14 + 2px line, dashed average, strip bars (min 4%, zero at .25 opacity, `title`); crosshair + tooltip on pointer hover (flips side past 60%) **and** keyboard: plot is focusable (`role="group"` labelled), Arrow Left/Right/Home/End move the active point and update a `role="status"` readout; tooltip text in text tokens |
| `stacked-bar-chart` | `categories` (Array of labels), `series` (Array of `{label, values, tone}`), `height` (Number = 150), `label` | columns with 2px gaps, top segment radius 3, hover/focus dims other columns to .45 and writes the readout into `role="status"`; columns focusable via roving tabindex (Arrow keys) |
| `heatmap` | `rows` (Array of labels), `columns` (Array of labels), `values` (2-D Array), `label`, `legendLow`, `legendHigh` | cell colour `color-mix(in oklab, var(--dbp-seq-650) <v>%, var(--color-base-300))`, `title` per cell, gradient legend, sr-only table |
| `chart-card` | `heading`, `description`, `view` (`chart\|table` = `'chart'`), `viewLabels` (Object = null ⇒ "Chart"/"Table"), `state`, `legend` (Array ⇒ `chart-legend`) | `section-card` + `segmented-control` (Chart/Table) in actions; slots `chart`, `table`, `footer`; hides inactive slot; preserves focus on the control | `dbp-chart-card:view-change` `{view}` (also updates itself: uncontrolled with `view` as initial) |

Stories: each `Default`, `Empty`, `EdgeValues`, `LongText`; `trend-chart`: `WithStrip`, `WithAverage`, `MultiSeries`; `stacked-bar-chart`: `ThreeSeries`; `heatmap`: `Week`; `chart-card`: `ChartView`, `TableView` (slots filled with `trend-chart` and `data-table`), `Loading`, `Error`.

Spec tests: Review Focus 2; keyboard: focus plot, ArrowRight ×3 updates readout to the 4th date, End jumps to last; hover shows tooltip with date and values; stacked columns roving focus + readout; heatmap sr table complete; chart-card toggles slots and emits once; reflow at 320.

### Task 12 (G12): Trace views

Boards: RecordDetail tree panel, inspector, waterfall (C14), graph (C15); inventory §1.6.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `trace-tree` | `nodes` (Array of `{id, kind, label, status: 'success'\|'error'\|'running'\|null, ms, start, depth, turn}`), `selectedId`, `filter` (String), `label` | `ul` with indent depth × 18px, `button[aria-pressed]` rows: `kind-chip`, label (error = text-error semibold), duration, "Failed" `status-badge`, `status-dot`; ArrowUp/Down move focus (roving tabindex); filter dims non-matching (does not remove) and announces count | `dbp-trace-tree:select` `{id}` |
| `node-inspector` | `node` (Object = null: node + `{startedText, latencyText, tokensText, modelText, costText, type, sourceId, error, request, output, scores: [{label, tone}]}`), `view` (`preview\|scores` = `'preview'`) | `aria-live="polite"` region; kind chip, `h2`, timing, badges, `segmented-control` Preview/Scores, `label-value-list`, `pre` blocks (error-soft for error, base-200 max-height 120 scroll, focusable region); null ⇒ empty state "Select a node"; slot `extra` (human score form) | `dbp-node-inspector:view-change` `{view}` |
| `waterfall-chart` | `nodes` (as trace-tree), `span` (Number ms = null ⇒ max end), `ticks` (Number = 4), `selectedId`, `label` | rows: 240px label column (indent depth×10 capped 2, kind chip, label + "· failed") + track with bar `left=start/span`, `width=max(0.5%, ms/span)`, min 3px; tones: series-1 plan/run/step, series-4 tool, series-7 LLM, critical failed; top axis seconds; legend; untimed nodes excluded with caption count; rows are buttons (select) | `dbp-waterfall-chart:select` `{id}` |
| `execution-graph` | `nodes`, `edges` (Array of `{from, to}`), `selectedId`, `turnFilter` (String = `'all'`), `turns` (Array of `{value, label}`) | packaged `aiux-node-map` (read its reference in full) with node cards (kind + label), failed path critical; turn filter `toggle-pill` radio group dims non-matching; selection synced with `selectedId` | `dbp-execution-graph:select` `{id}`, `:turn-change` `{value}` |

Stories: each `Default` (fixture: 18 nodes from RecordDetail board), `Empty`, `LongText`; tree: `Selected`, `Filtered`; inspector: `Tool`, `Llm`, `Failed`, `Scores`, `NoSelection`; waterfall: `Selected`, `EdgeValues` (zero span, untimed); graph: `TurnFiltered`, `Selected`.

Spec tests: tree arrow navigation and Enter selection emits; inspector announces via live region, Preview/Scores switch; waterfall bar geometry (`left`/`width` style) for a known node, failed bar uses critical tone + text "· failed", untimed caption count; graph emits select on node activation and turn filter emits; Review Focus 1–3. If `aiux-node-map` cannot render without platform calls, implement the C15 static SVG fallback (buttons absolutely positioned, Bézier edges) with the same API and add a spec test for keyboard selection.

### Task 13 (G13): Filter organisms A

Boards: Filters A, B, C, F, K; Overview R1 date popover; Records R2–R5; Leaderboard R3/R5 chips; FiltersMobile 1.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `filter-bar` | `range` (Object `{start, end, dynamicTimeRange}`), `presets` (Array, packaged picker `PresetOption[]`), `selects` (Array of `{id, label, options, value}`), `compare` (Boolean = null ⇒ hidden toggle), `compareLabel`, `status` (String, `role="status"`), `refreshLabel` (= `''` ⇒ hidden), `appliedCount` (Number) | packaged `aiux-date-range-picker` + `select-field`s + compare `aiux-toggle` + refresh `icon-button`; immediate; below 40rem collapses to range button + "Filters ({0})" button | `dbp-filter-bar:change` `{range?, id?, value?, compare?}`, `:refresh`, `:open-filters` |
| `filter-form` | `fields` (Array of `{id, label, type: 'text'\|'select', placeholder?, options?}`), `applied` (Object), `resultCount` (Number = null ⇒ "Show results"), `searchField` (String = id used for mobile search) | draft vs applied; dirty line `role="status"` "{0} changes not applied…" (+ warning dot); Reset (draft ⇐ empty) / Apply (submit, Enter); desktop grid (`cq-filters` equivalent with container variants); below 40rem: search `search-field` bound to `searchField` + "Filters ({0})" button opening `overlay-panel` sheet with the same fields + Reset + "Show {0} results" | `dbp-filter-form:apply` `{values}`, `:draft-change` `{values}` (so the page can update `resultCount`) |
| `applied-filters` | `filters` (Array of `{id, label, locked?}`), `label` (= `''` ⇒ "Applied filters, {0} applied"), `emptyText` | `role="group"` of `removable-pill`s + "Clear all" link button; after removal focus moves to the next pill, else previous, else "Clear all", else the group | `dbp-applied-filters:remove` `{id}`, `:clear` |
| `quick-filters` | `options` (Array of `{value, label, count?}`), `value` (String\|Array), `multiple` (Boolean), `label` | single-select labelled ⇒ `role="radiogroup"` of radio pills; multiple ⇒ toggle pills in `role="group"`; horizontal scroll, never wraps beyond one row; status text "{0} of {1} shown" when `shownText` (String) given | `dbp-quick-filters:change` `{value}` |
| `saved-views-menu` | `views` (Array of `{id, name, scope}`), `value` (id \| `''` ⇒ "Custom (unsaved)"), `label` (= `''` ⇒ "View"), `saveLabel` | trigger button (`aria-haspopup="menu"`) + `aiux-sn-popover` menu: `menuitemradio aria-checked` items (✓, name, scope caption), divider, "Save current filters as view…" `menuitem`; Arrow keys/Home/End in menu, Escape returns focus | `dbp-saved-views-menu:select` `{id}`, `:save` |

Stories: each `Default`, `Empty`, `LongText`; `filter-bar`: `WithCompare`, `Mobile` (visual 320/390); `filter-form`: `Dirty`, `Mobile`; `applied-filters`: `WithLocked`; `quick-filters`: `Multiple`, `WithCounts`; `saved-views-menu`: `Custom`, `Open`.

Spec tests: filter-form typing does not emit apply; dirty count text; Enter applies; Reset; mobile sheet opens from "Filters (n)", Show n results applies and closes, closing without apply discards draft; applied-filters focus-after-remove sequence; quick-filters radio arrow-key selection; saved-views menu keyboard + `aria-checked`; filter-bar date picker emits change via `date-filter-apply` simulation.

### Task 14 (G14): Filter organisms B

Boards: Filters E/H/I, Admin R4 field filters, FiltersMobile 2.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `condition-builder` | `fields` (Array of `{key, label, type: 'text'\|'number'\|'boolean'}`), `applied` (Array of `{field, operator, value}`), `max` (Number = 12), `operators` (Object = default map: text → contains/equals/starts_with/is_empty/is_not_empty; number → equals/greater_than/less_than/is_empty; boolean → equals) | rows (join label "Where"/"and", field, operator, value, remove); `.cond-row` grid restacks below 40rem; validation only after touch/Apply: empty value with non-`is_*` operator ⇒ error + `role="alert"` summary, Apply focuses first invalid; "Add filter" disabled at max with "{0} of {1} conditions"; Clear; dirty caption "Not applied yet" | `dbp-condition-builder:apply` `{conditions}` (allowlisted `field` keys only), `:clear` |
| `refine-panel` | `groups` (Array of `{id, legend, type: 'checkbox'\|'pills'\|'segmented', options: [{value, label, count?}], value}`), `resultCount` (Number) | fieldsets with legends; checkbox rows with counts / pill group / segmented; draft; Reset + primary "Show {0} results"; designed as `overlay-panel` content | `dbp-refine-panel:apply` `{values}`, `:draft-change` `{values}`, `:reset` |

Stories: each `Default`, `Empty`, `LongText`, `EdgeValues`; builder: `WithErrors`, `AtMax`, `Mobile`; refine: `InSheet` (inside `overlay-panel` open, bottom), `InDrawer`.

Spec tests: operator list changes with field type; error only after touch; Apply with error focuses the first invalid input and emits nothing; apply payload shape; remove row; max disables Add; refine counts and apply payload; draft discarded on reset.

### Task 15 (G15): Summary cards

Boards: Overview R3 health, R4 cost/outcomes/top agents; Analytics sources + Flow 2 levels; RecordDetail R3.

| Component | Properties | Behaviour |
|---|---|---|
| `health-score-card` | `score` (Number), `delta` (Object), `target` (Number = 80), `status` (`{tone, label}`), `subscores` (Array of `{label, value}`), `linkLabel`, `href` | `section-card` + `score-ring` lg + sub-score `progress-meter`s coloured by threshold (≥ target good, else warning) + "Below target {0}" caption + link |
| `share-breakdown` | `heading`, `description`, `segments` (Array of `{label, value, valueText?, meta?, color?}`), `total` (Object = null `{value, format, delta}`), `legend` (`table\|grid\|inline` = `'table'`), `barSize`, `note` (Object = null `{tone, text}`), `badge` (Object = null) | `section-card` + total `kpi`-style value + `share-bar` + `chart-legend` (table/grid/inline) + warning note row |
| `outcome-levels` | `levels` (Array of `{label, boxes: [{label, description, value, pct, tone}]}`), `emptyText` | per-level eyebrow + grid of bordered boxes (value + pct + `progress-meter` sm); 3 → 2 → 1 columns |
| `record-summary` | `heading`, `meta`, `copyValue`, `copyLabel`, `chips` (Array of `{tone, label}`), `stats` (Array for `label-value-list`) | `h1` 24/30, meta line, copy button (`navigator.clipboard`, guarded by `isServer`, announces "Copied" via `role="status"`), chips, stats strip (`label-value-list` grid 6 → 3 → 2) |

Stories: each `Default`, `Empty`, `EdgeValues`, `LongText`; `share-breakdown`: `GridLegend` (outcomes), `InlineLegend`, `PartialNote`; `health-score-card`: `BelowTarget`.

Spec tests: health sub-score below target shows caption and warning tone; share-breakdown legend table values; copy button writes to clipboard (grant permission) and announces; outcome-levels columns at 320; Review Focus 1–3.

### Task 16 (G16): Content cards & guides

Boards: Feed R5 card + R6 accordion + R7 help drawer; RecordDetail turns panel.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `feed-card` | `item` (Object: `{id, title, type, priority, ref, isNew, description, source, due, rank, scores: {importance, intent, time, core, fatigue, boost, final, exposures}, intentNote, href}`), `flipped` (Boolean) | front: badges, "#{rank} · score {final}", title, ref badge, desc clamp-2, caption, footer "Why this card?" (`aria-expanded`) + primary "Open task" link; back: "Scoring detail" + Back, `share-bar` (3 segments), score table; flip = opacity swap (reduced motion: none); focus to Back on flip, to trigger on unflip | `dbp-feed-card:flip` `{id, flipped}` |
| `turn-card` | `turn` (Object: `{n, input, time, agent, stepsText, open, steps: [{label, status, ms}], output, options: [String], scores: [{label, tone}]}`) | `section-card` heading "Turn {0}" + ghost xs "View in graph"; 4 columns (Input bubble, Execution `details` with step list + status badges, Output bubble + option chips, Scores) 4 → 2 → 1 | `dbp-turn-card:view-graph` `{n}` |
| `scoring-guide` | `steps` (Array of `{n, title, description}`), `simulator` (Object: `{priorities: [{value, label, importance}], priority, days, exposures, maxDays: 30, maxExposures: 14}`) | numbered `ol`; simulator with `select-field` + two labelled `input[type=range]` (value text announced), formula `code`, final score (40px) + `progress-meter`; fatigue tiers and exemption per Feed board script (pure function `scoreCard()` exported from the component module and unit-tested in `scoring-guide.test.js`) | `dbp-scoring-guide:change` `{priority, days, exposures, final}` |

Stories: each `Default`, `Empty`, `LongText`, `EdgeValues`; feed-card: `Flipped`, `Awareness`, `NotNew`; turn-card: `Collapsed`, `WithFailure`; scoring-guide: `HighFatigue`, `Exempt`.

Spec tests: flip keyboard + focus moves both ways; `aria-expanded`; Open task link href; turn-card details toggle with keyboard, view-graph event; `scoreCard` unit cases (fatigue tiers ≤2→0, ≤4→5, ≤6→10, ≤9→20, else 30; exempt when importance ≥8 or time ≥8; bounded 0–100); range inputs keyboard update the final score.

### Task 17 (G17): Editors & detail panels

Boards: Admin R5 edit form + R6 delete; Leaderboard R6 widget detail drawer.

| Component | Properties | Behaviour | Events |
|---|---|---|---|
| `entity-form` | `fields` (Array of `{name, label, type: 'text'\|'textarea'\|'select'\|'cascade'\|'tags'\|'toggle'\|'code', required?, options?, hint?, levels?, tree?, suggestions?, group?, span?: 1\|2}`), `values` (Object), `mode` (`new\|edit` = `'edit'`), `entity` (String), `saving` (Boolean), `submitted` (Boolean: show validation without interaction; host resets), `externalActions` (attr `external-actions`: render no footer; the template places Cancel/Save in `overlay-panel`'s `footer` slot and calls the public `submit()` / `cancel()` methods; read-only `dirty` getter), `hideHeading` (attr `hide-heading`: omit the h2 inside a panel that has its own heading; read-only `heading` getter returns "Edit {0}"/"New {0}") | header text "Edit {0}" / "New {0}" + required hint; fields in 2-column grid (1 below 40rem) using G6/G7 components; fieldsets for `group`; validation on submit and after touch; error summary `role="alert"` "{0} fields need attention…" with links focusing each field; dirty status "Unsaved changes"; Cancel / primary "Save {0}" (spinner + `aria-disabled` while saving); designed as `overlay-panel` content (slot `footer` usage documented) | `dbp-entity-form:save` `{values}`, `:cancel`, `:dirty-change` `{dirty}` |
| `widget-detail` | `externalActions` (attr `external-actions`) and `hideHeading` (attr `hide-heading`) as entity-form (getter `heading` = widget name); `widget` (Object: `{name, key, type, source, boostTier, health: {tone, label}, active, suggestion: {tone, text}, lifecycle: [steps], rankBins: [bins], rankAvgText, engagement: [items], editHref}`) | breadcrumbs (Leaderboard / Widget, first item button emits close), `h2`, caption, badges, suggestion `aiux-alert-message`, `funnel-chart` (lifecycle), `histogram`, `bar-list`; footer Close + primary "Edit widget in Admin" link | `dbp-widget-detail:close` |

Stories: each `Default`, `Empty`, `LongText`, `EdgeValues`; entity-form: `New`, `WithErrors`, `Saving`, `InDrawer` (inside `overlay-panel`); widget-detail: `NeverShown` (null metrics), `InDrawer`.

Spec tests: submit with missing required focuses the summary and lists each field, summary link focuses the field; cascade + tags integrate; dirty-change emits once on first edit; save payload; saving blocks double submit; widget-detail close events (button + breadcrumb), never-shown renders `—` and empty histogram state.

---

### Task 17b (G17b): Target-size sweep

After Wave 3 is committed: replace every container-based 44px target rule (`@max-[40rem]:min-h-*`, `@container (max-width: 39.99rem)` used for target size) in `src/lux/components/**` with `@media (max-width: 39.99rem)` rules; keep container queries that change layout. Also fix `segmented-control`'s host (`:host{container-type:inline-size}` gives it zero intrinsic width in flex/shrink-to-fit parents — move the container to an inner wrapper or drop it) and remove chart-card's `container-type: normal` override. Specs: for each changed field component add a 1280 assertion that a field inside a narrow (≤ 240px) wrapper keeps its desktop height, and keep the existing 320 ≥ 44px assertions.

---

## Wave 4 — Templates

Templates own transient UI state (active tab, open drawer, flipped card, selected node, draft filters) and render organisms; pages own data and URL state. Each template takes one `data` property (Object, documented with JSDoc `@typedef` at the top of the file) and re-emits organism events as template events listed below. Fixtures `src/lux/components/fixtures/<page>.js` export the board's data in the `data` shape. Each template has stories `Default`, `Loading` (every section `state="loading"`), `Empty`, `Error` (one section errors, others render), `LongText`, plus those listed; spec tests cover the listed interactions and a layout test per breakpoint (desktop column counts at 1366, tablet at 696, mobile at 390). Visual widths: 390, 696, 1024, 1366.

### Task 18 (G18): `overview-template` + `analytics-template`
- Overview: `page-header` (eyebrow, stale `status-badge` link, freshness caption, `filter-bar` with compare), KPI row 4 → 2 → 2 `kpi-tile` (sparkline visual + help + link), `chart-card` (`trend-chart` with strip/avg; table view `data-table`), `health-score-card`, 3 summaries (`bar-list` in `section-card`, `share-breakdown` table legend, `share-breakdown` grid legend), `activity-list` attention + recent (split 3fr/2fr). Events: `dbp-overview:filter-change`, `:refresh`.
- Analytics: `page-header` with breadcrumbs + badges, report `filter-bar`, `aiux-tab-group` (Overview/Agents (6)/Tools (7)/Conversations/Quality) with panels: Engagement `kpi-tile` plain row, Flow 1 accent tiles (5 → 3 → horizontal scroll-snap), sources `share-breakdown` + `data-table` with best/top badges, Flow 2 `toggle-card` topics + `outcome-levels` / two `funnel-chart`s / `view-state` empty with action; Agents `data-table` with footer + toolbar (`search-field`, `select-field`s); Tools `aiux-alert-message` + `data-table`; placeholder tabs `view-state`-style redirect cards with CTA links. Events: `dbp-analytics:filter-change`, `:tab-change`, `:topic-change`, `:empty-action`.
- Extra stories: Overview `Stale`, `Dark` (theme global), Analytics `AgentsTab`, `ToolsTab`, `TopicFunnel`, `TopicEmpty`.

### Task 19 (G19): `leaderboard-template` + `feed-template`
- Leaderboard: header + data-source `segmented-control` + source `aiux-alert-message`; `filter-bar`-style global filters (multi-select source + JTBD, test-traffic toggle) collapsing to "Filters (2)"; KPI strip `kpi-tile` compact 6 → 3 → 2; signal `funnel-chart` grid + outcome tiles; widget changes `activity-list` timeline; `quick-filters` + `data-table` (selection, trend column, mobile list with stats) ; detail in `overlay-panel` end with `widget-detail`; focus returns to the row on close. Events: `dbp-leaderboard:source-change`, `:filter-change`.
- Feed: header + `help-popover`-free help button opening `overlay-panel` with `scoring-guide`; preview controls (`combobox`, "Inspect pipeline", "Back to my feed"); recent `user-tile` grid (not previewing); degraded alert (previewing); feed `section-card` with badges + `segmented-control` (Cards/Table, join look) → `feed-card` grid (one flipped at a time) or `data-table` zebra; ranking `details` accordion with legend. Events: `dbp-feed:preview-change` `{user}`.
- Extra stories: Leaderboard `LiveData`, `RowSelected`, `EmptyTable`; Feed `Previewing`, `TableView`, `GuideOpen`.

### Task 20 (G20): `records-template` + `record-detail-template`
- Records: header + live badge + `saved-views-menu`; `filter-form` (desktop grid, mobile search + sheet); results `section-card`: count status, `applied-filters`, density `segmented-control` (Table/Compact/Cards, hidden below 40rem), `data-table` (`mobileLayout="list"`) or card grid; `pagination` with page sizes. Events: `dbp-records:apply`, `:view-select`, `:page-change`, `:density-change`.
- Record detail: `breadcrumbs` + back link; `id-lookup`; `record-summary`; failure `aiux-alert-message`; `aiux-tab-group` with icons (Session turns / Execution tree / Waterfall / Graph): `turn-card` list; `trace-tree` + `node-inspector` (split 3fr/2fr); `waterfall-chart`; `execution-graph` + inspector with human-score slot (`select-field` + Save). Selection shared across views. Events: `dbp-record-detail:view-change` `{view}`, `:node-select` `{id}`, `:lookup` `{value}`.
- Extra stories: Records `Cards`, `Compact`, `Filtered`, `NoResults`, `MobileSheetOpen`; Record detail `TreeView`, `WaterfallView`, `GraphView`.

### Task 21 (G21): `admin-template` + `logs-template`
- Admin: header; success toast via packaged `aiux-toast-notification` after save/delete; `aiux-tab-group` (Widgets/Taxonomy/Config/Exposures); CRUD `section-card`: count, refresh, "New {entity}"; `details` field filters with `condition-builder`; applied `applied-filters`; `data-table` (all sortable, Edit/Delete actions, mobile list with edit action); `pagination` simple; `overlay-panel` end with `entity-form` (fields from `data.forms[tab]`, fixing the board's widget-fields-on-every-tab ambiguity); `confirm-dialog` delete. Events: `dbp-admin:tab-change`, `:filters-apply`, `:save` `{entity, values, mode}`, `:delete` `{entity, id}`.
- Logs: header + Refresh; level `toggle-card` group (press again clears) + telemetry `kpi-tile` compact pair; table card toolbar (`search-field` debounce 400, count status, clear link); `data-table` (mono created, level badge, highlight, mobile list); empty state; `pagination` first/prev/next/last. Events: `dbp-logs:level-change`, `:search`, `:sort-change`, `:page-change`, `:refresh`.
- Extra stories: Admin `EditorOpen`, `DeleteConfirm`, `FilterErrors`, `TaxonomyTab`; Logs `LevelSelected`, `Searching`, `NoResults`.

---

## Known gaps (packaged components)

- `aiux-alert-message` in dark mode renders `success` olive and `info` green (platform dark tokens); meaning stays in the text, so not colour-only, but the tones read oddly.
- `aiux-date-range-picker` trigger is 38px tall below 40rem (rule: 44px) and exposes no part/size hook to raise it; recorded for the platform owner, not worked around.

---

## Task 22: Full verification, pull request and Opus review loop (orchestrator)

- [ ] **Step 1:** `pnpm lint`, `pnpm run test:unit`, `pnpm run test:stories` (fresh Storybook, no reuse), `pnpm run test:visual`, `pnpm build` (credential-only failure is recorded, not fixed); delete `src/fluent/generated/keys.ts` if the build creates it. All green.
- [ ] **Step 2:** Visual sign-off: the orchestrator opens every template screenshot (8 templates × 4 widths × 2 themes) and one screenshot per component in dark, compares with the boards, and dispatches fixes (developer → reviewer loop) for any mismatch.
- [ ] **Step 3:** `git push -u origin lucasschirm-app/Design`; `gh pr create --base main` with a body listing: component catalogue by level, decisions taken (this plan's *Decisions*), gates run with counts, known gaps.
- [ ] **Step 4: Opus review loop** — dispatch an Opus agent with the PR number, the plan path and the boards path: "Review the whole PR (`gh pr diff`), not only style: correctness, API consistency across components, accessibility, i18n, test quality, plan conformance, design fidelity (open screenshots in `visual-results/`). Report findings `[blocker|major|minor] file:line — problem — expected`, or `CLEAN`." For each finding batch: Haiku developer fixes (grouped by component) → Sonnet reviewer checks the fix → orchestrator gates + commit + push → new Opus review of the updated PR, passing the previous findings so it reports only new ones or unresolved ones. Repeat until Opus returns `CLEAN`.

## Task 23: Orchestration agents (orchestrator)

**Files:** Create `.claude/agents/task-orchestrator.md`, `.claude/agents/component-developer.md`, `.claude/agents/component-reviewer.md`, `.claude/agents/pr-reviewer.md`; Modify `.claude/CLAUDE.md` (agents table), `AGENTS.md` (one line pointing to the agents and `docs/components/conventions.md`).

- `task-orchestrator` (`model: inherit`, tools: all): coordinates developer and reviewer agents for component work in this repo using the process in this plan: dispatch → review → fix loop until `CLEAN`, shared Storybook, wave gates, per-group commits, PR + Opus review loop; never writes production code itself except gate fixes it re-verifies; never trusts self-reports.
- `component-developer` (`model: haiku`): the developer brief above, generalised (reads the task spec given in the prompt).
- `component-reviewer` (`model: sonnet`, read-only tools + Bash for running tests): the reviewer brief above.
- `pr-reviewer` (`model: opus`, read-only + Bash/gh): the PR review brief from Task 22 Step 4.
- [ ] Commit `Add task orchestrator and component agents`, push, and re-run the Opus review once on the final diff.
