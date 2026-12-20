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
- Styles: `aiux-` DaisyUI classes and Tailwind utilities. Colours only through theme tokens (`text-text-secondary`, `bg-base-200`, `border-base-300`, `text-error` …) or `shared/dataviz.js` (`datavizTokens` in `static styles`; `markTone(tone)` for fills/strokes of data marks — status tones map to the bright status palette; `toneVar(tone)` for tone-coloured text; `SERIES`, `SEQ`). No hex, no `--now-*`.
- Design tokens the platform does not define: `--color-*-soft` (primary, success, warning, error, info, neutral), `--color-serious`, `--color-focus`, `--color-background-inverse`, `--color-text-inverse`. Soft fills are `color-mix(in oklab, var(--color-<tone>) 12%, var(--color-base-100))`; inverse surfaces use `var(--color-base-content)` with `var(--color-base-100)` text; serious uses `var(--dbp-status-serious)` for marks only (with text in a text token). `--color-text-primary|secondary|tertiary` and `--color-border-subtle|default` exist (`text-text-tertiary`, `border-[var(--color-border-subtle)]`).
- **Tailwind variables in shadow roots:** Chrome ignores Tailwind's `@property` defaults inside shadow roots and the platform fallback only targets browsers without `@property`; `tailwind.app.css` now restores `--tw-border-style` and `--tw-outline-style`, so `border` and `outline-*` utilities render. Other `--tw-*`-based utilities (ring, shadow, translate, scale) may still need static styles — verify in the screenshots.
- **Focus ring:** historically `outline-2` alone drew nothing in shadow roots (fixed above); keep the explicit form below anyway. Every focusable control uses `focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]` (or the same in `static styles`), and specs assert it after `tabTo`: `getComputedStyle(el).outlineStyle !== 'none'`.
- **Selected states:** pressed/selected pills use `aiux-pill-primary` (never `aiux-pill-active`, a neutral grey); pressed buttons add `aiux-btn-active`. A pressed state must be visible without colour alone being subtle in dark mode.
- **44px touch targets key off the viewport, never a container:** target size is about the device, not the component's width. Every component uses `@media (max-width: 39.99rem)` in `static styles` for the 44px minimum. Container queries are only for layout reflow (column counts, stacking). A `@max-[40rem]:min-h-11` on a field that sits in a 176px desktop filter column wrongly makes it 44px on desktop.
- **Surfaces:** components do not paint a `:host` background; atoms and molecules inherit the surface they sit on (Storybook paints `--color-base-100`, like a card). Only containers that are surfaces in the design (`aiux-card`, overlays, templates' page background `bg-base-200`) set one. Dark `--color-primary` is overridden in `src/lux/theme.js` (`token_overrides.dark`) to the design's `#8CCBE6`, so primary fills and text are readable in both themes.
- **Forced colours:** every component with colour-only marks has an `@media (forced-colors: active)` block: data marks (SVG paths, bar segments, rings) set `forced-color-adjust: none` so the data stays visible; tracks get a `ButtonBorder` border; dots/ticks use `CanvasText`. Pressed/selected/current states get `forced-color-adjust: none; background: SelectedItem; color: SelectedItemText; border-color: SelectedItem` (persistent selection is SelectedItem, never Highlight) (spec: `page.emulateMedia({forcedColors: 'active'})` and compare pressed vs unpressed computed styles). Avoid `tabular-nums` on grouped numbers (it widens the separator in the platform font).
- **Links from data:** every `href` that comes from a property goes through `safeHref()` from `shared/url.js` (drops `javascript:`, `data:`, `vbscript:` and protocol-relative URLs). If it returns `''`, render the content without a link. Specs include a test that `href="javascript:alert(1)"` renders no `href`.
- **`datavizTokens` everywhere a `--dbp-*` colour can appear:** the tokens are declared on each component's `:host`, so a component that renders a colour it received as data (`color: 'var(--dbp-series-2)'`) or from `markTone()`/`SERIES` must include `datavizTokens` in its own `static styles` — otherwise the colour is transparent. Specs assert a swatch/bar computed colour is not transparent.
- Badge tones: `success | warning | serious | error | info | neutral | primary` → `aiux-badge-success | -warning | -high | -error | -info | -neutral aiux-badge-soft | -primary`. Status dots: `aiux-status-success | -warning | -error | -info | -primary`, default for neutral.
- Responsive: never put `container-type` on `:host` — a host container has no intrinsic inline size, so the component collapses to 0px in flex rows and shrink-to-fit parents (seen in segmented-control, breadcrumbs, saved-views-menu, applied-filters). Keep `:host { display: block; }`. If nothing queries the container, drop `container-type`. If the layout depends on width, put `container-type: inline-size; contain-intrinsic-inline-size: 20rem` on the component's inner root wrapper (a size container also has no intrinsic width, so the 20rem fallback keeps it at the narrow layout instead of 0px in shrink-to-fit parents; in block and flex-fill parents it fills the parent as usual); Tailwind container variants `@min-[40rem]:` (tablet) and `@min-[64rem]:` (desktop). Below 40rem interactive targets are at least 44px tall.
- Icons: `icon({name, size})` from `@servicenow/aiux/aiux-directive-icon`, decorative inside labelled controls. Board icon → platform name: calendar `calendar`, down `chevron-down`, right `chevron-right`, left `chevron-left`, check `check`, refresh `arrow-clockwise`, download `download`, filter `filter`, more `ellipsis-h`, help `circle-question`, checkc `circle-check`, alert `triangle-exclamation`, aup `arrow-up`, adown `arrow-down`, info `circle-info`, zap `lightning`, clock `clock`, user `user`, users `user-group`, search `magnifying-glass`, bookmark `bookmark`, msg `comment`, list `list`, shield `shield`, columns `column-three`, x `close`, edit `pencil`, trash `trash`, plus `plus`, sparkles `ai-sparkle`, graph `tree-flow`, back `arrow-left`, cards `grid`, table `table`, flip `rotate-clockwise`, ext `square-arrow-up-right`, copy `duplicate`, bars `timeline`, sliders `sliders`, gauge `chart-speedometer`, lock `lock`, tree `tree`.

## Stories (Storybook harness rules)

- Title `Components/<Level>/<Title Case Name>`; meta `parameters: {aiux: {mocks: []}}`; templates also set `layout: 'fullscreen'`.
- `render` returns an HTML string. Escape every value with `attr()`, arrays/objects with `json()`: `import {attr, json} from '@playbook/story';`.
- **One root element per story: the component itself.** The smoke test reads `#storybook-root`'s first child; a wrapper `div` or several instances fail it. Slotted children inside the component are fine.
- **Every story renders visible text.** The smoke test collects the story's text through nested shadow roots (text rendered by child components counts; style/script text does not). A story whose component renders no text at all (an empty badge) fails it; test that case in the spec with `setProps` instead.
- Overlays render open from the story args (`open`), so screenshots show them.

## Specs

- `tests/storybook/<name>.spec.mjs`, one `test` per behaviour, story ids `components-<level>-<name>--<export-in-kebab>`.
- Helpers: `openStory` (`./support/story.mjs`); `setProps`, `expectNoOverflow`, `expectFiniteSvg`, `tabTo`, `captureEvents` (`./support/components.mjs`).
- Speed: never `page.goto` a story or wait for `networkidle`/fixed timeouts; `openStory` (or `gotoStory(page, id, {globals: {theme: 'dark'}})` for globals) waits for Storybook's own "finished" render phase and keeps the shared dev server's load low. Change props in place with `setProps` instead of opening a second story. Tests over 20 s are listed at the end of every run.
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
