# AGENTS.md

Guidance for AI coding agents working in **Dashboard Boilerplate**.

## Start Here

Use `AGENTS.md` as the canonical guidance file for coding agents such as Claude Code, Gemini CLI, Codex, Cascade, and other repository-aware assistants. Tool-specific files such as `CLAUDE.md` and `GEMINI.md` should point back here instead of duplicating project rules.

## Mandatory UI Edit Checklist

For any request that involves building or updating UI, run the `ui-discovery` check first — before writing code or making a plan — for every UI request, including follow-up edits, even if the skill is already loaded.

Use the ServiceNow AIUX skills before changing app code:

- `ui-discovery` — see Mandatory UI Edit Checklist above
- `aiux:aiux-build` for pages, routes, layouts, widgets, server scripts, `AIUXElement` lifecycle/decorators/loaders/context patterns, and deploy pipeline work
- `accessibility:accessibility` for accessibility audits and fixes
- `aiux-storybook-testing` for stories, Playwright specs, and server-script unit tests of every new or modified component

The ServiceNow agent packs are declared in `package.json`, under `devDependencies` or `dependencies`, so they install with the project. A `postinstall` script copies the skills of every `@servicenow/agent-pack-*` package that `package.json` declares, from `node_modules/@servicenow/agent-pack-*` into `.claude/skills`, then symlinks `.claude/skills` into `.agents/skills` so any agent can read them — automatically on every `pnpm install`, no manual step, and it works for any agent rather than relying on a Claude-specific hook. Run `pnpm agent:skills` to force a re-copy (e.g. after editing a skill, or if you installed with `--ignore-scripts`).

Keep `.claude/skills/` and the `.agents/skills` link out of `.gitignore`: some coding agents block reads of Git-ignored files, including skill references. Keep dependencies, caches, secrets, and build outputs ignored; do not enable blanket access to Git-ignored files just to read skills. Skill copies remain excluded from ESLint. Review changes after `pnpm install` or `pnpm agent:skills`, which refresh the copies and can overwrite local edits.

## Project Rules

- Components extend `AIUXElement` from `@servicenow/aiux/aiux-components-core`, never `LitElement`
- Guard browser globals with `isServer` from `lit`
- Use Tailwind + DaisyUI for styling; no `--now-*` CSS tokens
- `aiux.json#basename` defines the app URL. If a legacy `package.json#aiux.basename` is present, keep it aligned.
- Run `pnpm build`, `pnpm lint`, and `pnpm test` before deploy

## Component Playbook and Tests (required)

Every new or modified widget (`src/lux/widgets/`) or component (`src/lux/components/`, `src/lux/pages/*/components/`) must ship in the same change with:

- **Stories** — a co-located `<name>.stories.js` (Storybook CSF3) covering at least: default, loading, empty or fallback, error, and long-text states, plus any permission-dependent state. Stories must declare every platform call they trigger in `parameters.aiux.mocks`; no story may depend on a ServiceNow instance.
- **Playwright spec** — `tests/storybook/<name>.spec.mjs` asserting the component's behavior through Storybook: rendered content per state, user interactions (mouse and keyboard), emitted events, and error recovery. The all-stories smoke test (renders, no page or console errors, no unmocked `/api/now` calls, no axe WCAG 2.2 AA violations) runs on every story automatically and must stay green.
- **Server-script unit tests** — a co-located `server-script.test.js` (`node:test`, Glide fakes) when the component has a `@server` script.

Route pages (`page.js`), layouts, and `application.js` are out of scope until the harness supports loader data and layout interceptors; see the skill's harness-internals reference.

Use the `aiux-storybook-testing` skill to write and maintain these. A component change is not done until `pnpm test`, `pnpm lint`, and `pnpm build` pass. Do not delete or weaken an existing story or test to make a change pass.

## Component Library

`src/lux/components/` holds the presentational components the dashboard pages are built from, organised by atomic design: `atoms/`, `molecules/`, `organisms/`, `templates/`, plus `shared/` (pure helpers with `node:test` tests) and `fixtures/` (board data for stories, excluded from the build).

- Components extend `AIUXElement`, make no platform calls, take data through properties and emit `dbp-<name>:<action>` events. Pages load data and render one template.
- Imports point down or sideways, never up a level. Packaged modules are imported in the `@servicenow/aiux/<name>` form (the only form Storybook resolves).
- Every component ships its stories and Playwright spec (see Component Playbook and Tests). One root element per story, and every story renders visible text.
- Authoring reference: `docs/components/conventions.md`. Build plan: `docs/superpowers/plans/2026-12-19-dashboard-component-library.md`. Design boards: `docs/design/canvas/`.
- Agents: `.claude/agents/` defines `task-orchestrator` (coordinates the work), `component-developer` (haiku), `component-reviewer` (sonnet) and `pr-reviewer` (opus); the process is in the build plan's *Execution process* and the rules in `docs/components/conventions.md`.
- Visual check: `pnpm run test:visual` screenshots every component story at several widths in light and dark (`visual-results/`, git-ignored) and runs axe in dark mode.

## Pages

`src/lux/pages/<route>/page.js` are thin route pages: each is `class XPage extends DashboardPage(AIUXElement)` (a mixin in `src/lux/pages/shared/dashboard-page.js`; the build only routes a page whose class visibly extends `AIUXElement`), reads its state from the URL, loads mock data through an `async` service in `src/lux/data/` (static mock only, no platform calls), maps it with a pure view model and renders exactly one template. Strings live in the route's `messages.js`.

- Rules, file set and gate: `docs/pages/conventions.md`. Build plan: `docs/superpowers/plans/2026-12-20-dashboard-pages.md`.
- Services and view models are pure and tested with `node --test`; pages are rendered in Storybook as `Pages/<Name>` stories through their real loader (a stub router records `navigate` calls), so the smoke, axe and visual suites cover them.
- Exception: `/incidents` and `/incidents/[id]` show live `incident` data through packaged AIUX list and record components (see *Live-data pages* in `docs/pages/conventions.md`).
- The same agents do page work: `component-developer` builds a page task, `component-reviewer` reviews it.

## Commands

```bash
pnpm dev
pnpm build
pnpm lint
pnpm run deploy
pnpm run storybook
pnpm run test:unit
pnpm run test:stories
pnpm run test:visual
pnpm run test:app   # real-app smoke: needs `pnpm dev` running and APP_USER / APP_PASSWORD for the instance
pnpm test
```

Use `pnpm run deploy`, not `pnpm deploy`: pnpm's built-in workspace deployment command shadows the package script.

CI: `.github/workflows/storybook-tests.yml` runs lint, unit tests, and the Playwright Storybook suite on every pull request.

## App Shell Defaults

- `application.js` uses the shared `aiux-nav-layout` with the unified sidebar and user menu (`unifiedExperience: true`). Reuse the shell rather than copying Core UI components.
- Other nav features (global Search/Browse menus, notifications, session controls, theme toggle, density picker) are on by default, so `application.js` doesn't list them. The app-owned items (Overview, Analytics, Leaderboard, Feed, Records, Manage, Logs) come from `src/lux/navigation.js`; keep them alongside the shared menus.
- To turn a default feature off, add it to `features` in `application.js` as `false` (for example `notifications: false`). Platform permissions still govern privileged actions; menu visibility does not grant roles. Colors and shape are configured separately in `theme.js`.

## Verification and Generated Files

- SDK installation success does not verify runtime access or rendering. Check authenticated SSR responses and browser behavior; an unauthenticated HTTP 302 only confirms an authentication redirect.
- The dashboard pages have no explicit page ACL decorators. Review intended page access before deployment; do not disable ACL checks to fix routing problems.
- Build output, `.aiux-runtime/`, `<srcDir>/pages/.widget-sandbox*/`, `storybook-static/`, `test-results/`, `playwright-report/`, `visual-results/`, `.storybook/.generated/`, and `.storybook/storybook.lock` are generated. `<srcDir>` is the value of `srcDir` in this app's `aiux.json` (scaffolded as `src/lux`). Git and ESLint exclude the runtime cache and sandbox directories; keep authored pages and widgets under all existing lint rules.

## Optional Local Karuna Checkout

For framework development with a configured Karuna checkout, the full launcher can serve this app from local source and Core UI from the instance. From this app directory, replace `/path/to/karuna` with the checkout path:

```bash
AIUX_REPO_ROOT=/path/to/karuna AIUX_DEV_EXPERIENCE_FALLBACK=true node /path/to/karuna/aiux/cli/index.js dev --apps .
```

- The fallback flag enables instance-backed pages when no local page matches. Core UI has no local page registry, so it needs this lookup in development mode.
- The full launcher starts both services behind one proxy. Do not run the Core UI-only launcher alongside it; both claim the proxy port.
- Open the app under `/aiux/dashboard-boilerplate/home` and Core UI under `/aiux/ui/home` on the configured proxy origin. The SDK's instance deployment port is not necessarily the browser-facing AIUX port.
- `serve` selects instance-backed production mode and enforces the experience-approval list. An unapproved experience returns “Experience not available” before page ACL evaluation. Use normal development mode for local work or follow the production approval process; do not change ACLs or approval rules as a workaround.
