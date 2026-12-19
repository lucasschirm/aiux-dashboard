# Component library conventions

Authoring reference for `src/lux/components/`. The canonical example is
`src/lux/components/atoms/status-badge/` with `tests/storybook/status-badge.spec.mjs`:
copy its structure. The build plan is
`docs/superpowers/plans/2026-12-19-dashboard-component-library.md`; the design
boards are `docs/design/canvas/*.dc.html`.

## Levels

| Level | Folder | Rule |
|---|---|---|
| Atom | `atoms/` | One element or one mark. Imports only `shared/` and packaged directives. |
| Molecule | `molecules/` | A few atoms with one job (a field, a tile, a list row). |
| Organism | `organisms/` | A self-contained section: table, chart with axes, filter panel, editor. |
| Template | `templates/` | A whole page layout. Takes one `data` object, owns transient UI state (tab, open drawer, draft filters), emits page events. Pages pass data to it and nothing else. |

Imports point down or sideways at the same level, never up. `fixtures/<page>.js`
holds board data for stories (excluded from the build). `shared/` holds pure
helpers with `node:test` tests.

## Component file

- `@customElement('x-2350307-dashboar-dashboard-boilerplate-<name>')`, folder and file `<name>`.
- `extends AIUXElement` from `@servicenow/aiux/aiux-components-core`. Presentational only: no `@server`, no `aiuxFetch`, no `/api/now` calls.
- **Imports of packaged modules use the `@servicenow/aiux/<name>` form** (for example `@servicenow/aiux/aiux-directive-icon`, `@servicenow/aiux/aiux-components-tabs`, `@servicenow/aiux/aiux-sn-popover`). The ui-discovery references print `@servicenow/<name>`; the app build accepts both, but only the long form resolves in Storybook.
- Properties: `@property({type, attribute?, description: i18n.getMessage('…')}) name = default;`. camelCase names set a kebab-case `attribute`. Arrays and objects use `type: Array` / `type: Object` so stories pass JSON attributes. Internal state uses `@state()`.
- Events: `emit(this, 'dbp-<name>:<action>', detail)` from `shared/events.js`. Controlled components emit and wait for the host to update the property.
- Strings: every component-owned string is `i18n.getMessage('<literal>', [params])` from `@servicenow/aiux/aiux-services`, with `{0}` placeholders. Data strings arrive translated.
- Values: raw numbers and ISO dates in; `formatValue(value, format)` from `shared/format.js` out. `null`/`NaN` show `—`.
- Styles: `aiux-` DaisyUI classes and Tailwind utilities. Colours only through theme tokens (`text-text-secondary`, `bg-base-200`, `border-base-300`, `text-error` …) or `shared/dataviz.js` (`datavizTokens` in `static styles`, `toneVar()`, `SERIES`, `SEQ`). No hex, no `--now-*`.
- Badge tones: `success | warning | serious | error | info | neutral | primary` → `aiux-badge-success | -warning | -high | -error | -info | -neutral aiux-badge-soft | -primary`. Status dots: `aiux-status-success | -warning | -error | -info | -primary`, default for neutral.
- Responsive: `:host { display: block; container-type: inline-size; }` when the layout depends on width; Tailwind container variants `@min-[40rem]:` (tablet) and `@min-[64rem]:` (desktop). Below 40rem interactive targets are at least 44px tall.
- Icons: `icon({name, size})` from `@servicenow/aiux/aiux-directive-icon`, decorative inside labelled controls. Board icon → platform name: calendar `calendar`, down `chevron-down`, right `chevron-right`, left `chevron-left`, check `check`, refresh `arrow-clockwise`, download `download`, filter `filter`, more `ellipsis-h`, help `circle-question`, checkc `circle-check`, alert `triangle-exclamation`, aup `arrow-up`, adown `arrow-down`, info `circle-info`, zap `lightning`, clock `clock`, user `user`, users `user-group`, search `magnifying-glass`, bookmark `bookmark`, msg `comment`, list `list`, shield `shield`, columns `column-three`, x `close`, edit `pencil`, trash `trash`, plus `plus`, sparkles `ai-sparkle`, graph `tree-flow`, back `arrow-left`, cards `grid`, table `table`, flip `rotate-clockwise`, ext `square-arrow-up-right`, copy `duplicate`, bars `timeline`, sliders `sliders`, gauge `chart-speedometer`, lock `lock`, tree `tree`.

## Stories (Storybook harness rules)

- Title `Components/<Level>/<Title Case Name>`; meta `parameters: {aiux: {mocks: []}}`; templates also set `layout: 'fullscreen'`.
- `render` returns an HTML string. Escape every value with `attr()`, arrays/objects with `json()`: `import {attr, json} from '@playbook/story';`.
- **One root element per story: the component itself.** The smoke test reads `#storybook-root`'s first child; a wrapper `div` or several instances fail it. Slotted children inside the component are fine.
- **Every story renders visible text.** A story whose component renders nothing (empty label) fails the smoke test; test that case in the spec with `setProps` instead.
- Overlays render open from the story args (`open`), so screenshots show them.

## Specs

- `tests/storybook/<name>.spec.mjs`, one `test` per behaviour, story ids `components-<level>-<name>--<export-in-kebab>`.
- Helpers: `openStory` (`./support/story.mjs`); `setProps`, `expectNoOverflow`, `expectFiniteSvg`, `tabTo`, `captureEvents` (`./support/components.mjs`).
- Locators pierce shadow roots: `page.locator(HOST).getByRole(…)`. Assert roles, names and text first; classes only for pinned mappings.
- Cover: each state story; keyboard (Tab/Enter/Space/Arrows/Escape, then `toBeFocused()`); events (`captureEvents` then assert detail and count); empty data; degenerate numbers (`expectFiniteSvg`); 320px reflow (`openStory(…, {width: 320})` + `expectNoOverflow`).

## Commands (shared Storybook on port 6006)

```bash
pnpm exec eslint src/lux/components/<level>/<name> tests/storybook/<name>.spec.mjs
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/<name>.spec.mjs
PW_REUSE_STORYBOOK=1 pnpm exec playwright test tests/storybook/all-stories.spec.mjs -g "components-<level>-<name>--"
PW_REUSE_STORYBOOK=1 pnpm run test:visual -g "components-<level>-<name>--"   # PNGs in visual-results/<story-id>/
pnpm run test:unit                                                             # shared/ helpers
```
