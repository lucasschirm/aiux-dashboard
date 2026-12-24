# Dashboard Boilerplate

## Pages

Each route page reads its state from the URL, loads static mock data through an `async` service in `src/lux/data/`, and renders one template (see `docs/pages/conventions.md`). Navigation groups are separated by dividers in `src/lux/navigation.js`; `/home` redirects to `/overview`, the landing page.

| Route | Nav item | Template | In the URL |
|---|---|---|---|
| `/overview` | Overview | `overview-template` | `range`, `users` |
| `/analytics` | Analytics | `analytics-template` | `tab`, `range`, `users` |
| `/leaderboard` | Leaderboard | `leaderboard-template` | `range`, `source`, `type`, `audience`, `sources`, `jtbd`, `test`, `quick`, `widget` |
| `/feed` | Feed | `feed-template` | `user` |
| `/records` | Records | `records-template` | `q`, `user`, `agent`, `state`, `days`, `view`, `page`, `size` |
| `/records/:id` | (from a Records row) | `record-detail-template` | `view`, `turn`, `node` |
| `/admin` | Manage | `admin-template` | `tab`, `query`, `page` |
| `/logs` | Logs | `logs-template` | `level`, `q`, `sort`, `page` |

## Component library

The library follows atomic design (atoms, then molecules, then organisms); components are presentational, taking data through properties and emitting `dbp-<name>:<action>` events, and the full authoring rules are in `docs/components/conventions.md`.

### Atoms

| Component | What it does | When to use it |
| --- | --- | --- |
| `avatar` | Round avatar showing up to two initials from a name, or an image; hidden from assistive technology unless labelled. | Next to a person or entity name when a picture or initials are needed. |
| `delta-indicator` | Shows a change against a comparison period as an arrow, a formatted value and a screen-reader direction word. | For a change figure beside a value; for a whole headline metric use `kpi-tile`. |
| `icon-button` | Icon-only button that renders a native button, or a link when `href` is set, with the label as name and tooltip. | For an icon-only action in a toolbar or table row; set `show-label` to show the text. |
| `kind-chip` | Small uppercase tag showing a trace node kind: PLAN, RUN, STEP, TOOL, LLM or GROUP. | To label the kind of a trace node; for any other label use `status-badge`. |
| `progress-meter` | Bar filling toward a total, with an optional target tick, a spoken value and a visible caption. | For progress toward a total or target; for a 0 to 100 score use `score-ring`. |
| `removable-pill` | Applied filter pill with a remove button; a locked pill shows a lock icon and no button. | For one applied filter; for a group of applied filters with Clear all use `applied-filters`. |
| `score-ring` | Score from 0 to 100 drawn as a ring with the value in the centre and an optional caption; a missing score shows an em dash. | For a single 0 to 100 score; for a linear amount toward a total use `progress-meter`. |
| `share-bar` | One 100% bar split into segments by share of a total, with an optional caption. | For parts of a whole in a single bar; for a labelled breakdown with a legend use `share-breakdown`. |
| `sparkline` | Inline trend line of numbers drawn left to right, with an optional filled area and caption; decorative unless labelled. | Inside a KPI or table row to show direction over time; for axes and a full chart use `trend-chart`. |
| `status-badge` | Text label with a tone, and optional dot, icon, tooltip or link; the label is always visible. | For a status, category or count label that has text; for a coloured dot without text use `status-dot`. |
| `status-dot` | Coloured dot whose status text is read by screen readers only. | Beside a visible label that already states the status; for a labelled status use `status-badge`. |
| `status-tracker` | Row of equal coloured segments, one per run, check or day, with a summary for screen readers and a visible caption. | For pass or fail history across a series of runs or days; for one status use `status-badge`. |
| `toggle-pill` | Quick filter chip in toggle mode (`aria-pressed`) or radio mode (`aria-checked`), with an optional count; controlled by the host. | For one chip in a quick-filter group; for a large card-sized toggle use `toggle-card`. |

### Molecules

| Component | What it does | When to use it |
| --- | --- | --- |
| `activity-list` | List of activity rows in attention, recent or timeline layout, each with a title, status, time or action. | For a feed of recent or attention-worthy activity; for mobile record rows with stats use `record-list`. |
| `bar-list` | Ranked horizontal bars: label, track sized to the largest value, and value text; rows can link to a record. | To rank items by one magnitude; for counts across ordered bins use `histogram`. |
| `breadcrumbs` | Hierarchy trail where linked items navigate, id-only items emit `select`, and the last item is the current page. | To show location in a hierarchy above a page or detail view. |
| `cascade-select` | Dependent selects where each level's options come from the level above, and changing a level clears the levels below it. | For a chain of related choices, such as a category then a subcategory; for one independent choice use `select-field`. |
| `chart-legend` | Key for a multi-series chart: one swatch per series with its label and optional value, as inline, grid or table layout. | To map colours to the series of a multi-series chart; use the table layout when exact values are needed. |
| `combobox` | Single-value combobox with a filtered listbox that follows the APG pattern; it opens after `min-chars` or ArrowDown. With a value, entering the box selects its label and lists every option with the current one checked, so typing searches straight away. | To choose one value from a long list that needs searching; for a short fixed list use `select-field`. |
| `confirm-dialog` | Confirmation dialog for destructive or important actions, with Cancel focused first. | Before a delete or another action that cannot be undone. |
| `funnel-chart` | Ordered stages of one process as bars, with drops between stages and a table listing every stage. | To show conversion or drop-off through ordered steps; for a single distribution use `histogram`. |
| `help-popover` | Help icon button that opens a short explanation popover with an optional link. | To explain how a value or label is calculated, placed beside the label or heading. |
| `histogram` | Vertical bars for a distribution across ordered bins, sized to the largest bin, with a table of exact values. | To show a distribution across ordered bins; for ranked items use `bar-list`. |
| `id-lookup` | Single-line box with a monospace input and a submit button for looking up an identifier. Property `error` marks the input invalid and shows the message inline. | To look up one record or conversation by its ID; for free-text search use `search-field`. |
| `kpi-tile` | KPI card with a headline value, its change, an optional visual (sparkline, target, score, tracker or comparison), a footer and a link. | For one headline metric on a dashboard; for a strip of facts within a record use `label-value-list`. |
| `label-value-list` | Definition list of label and value pairs in grid, stack or inline layout. | For record facts or a stats strip; for a headline metric with a change use `kpi-tile`. |
| `multi-select` | Multi-select filter. From 40rem of viewport, a field with two removable badges and `+N`; open, a count, a search input and a list where each pick applies at once. Below 40rem, a button that opens a bottom sheet whose changes are a draft until Done. | To pick several values from a filter list; for one value use `select-field` or `combobox`. |
| `overlay-panel` | Side panel on a native modal dialog, as an end drawer, a bottom sheet or a centred box; the host controls `open`. | To show a secondary task or detail over the page; for a yes or no question use `confirm-dialog`. |
| `page-header` | Top of a page with breadcrumbs or an eyebrow, an h1 heading, a lead, badges and actions. | Once at the top of a page; for a region inside a page use `section-card`. |
| `pagination` | Page navigation in numbered or simple mode, with an optional rows-per-page select. | Below a list or table to move between pages. |
| `record-list` | Mobile list with one full-width row per record: title, meta lines, optional stats and trend, with search matches highlighted. | For record rows on narrow screens; for a full table with sorting use `data-table`. |
| `search-field` | Search input with a leading icon, an optional debounce and a clear button that emits `clear`. | For free-text search of a list; for an identifier lookup use `id-lookup`. |
| `section-card` | Titled surface for one data region, with header slots for badges and actions and state views for non-ready data. | To frame one data region on a page; for a region that switches between chart and table use `chart-card`. |
| `segmented-control` | One-of-many choice shown as a group of toggle buttons, in box or join style, with optional icons and counts. | To choose one view or mode from a few options in a row; for a long list of options use `select-field`. |
| `select-field` | Labelled native select for one value from a short list, with hint, error and an optional info popover. | For one value from a short fixed list; for a long searchable list use `combobox`. |
| `tag-input` | Chips for a list of strings, with an input that filters suggestions and an optional maximum count. | To enter several tags; for choosing from a fixed list of values use `multi-select`. |
| `text-field` | Labelled single-line or multi-line text field with hint, error, disabled and monospace options. | For free-text entry; for search use `search-field` and for a fixed choice use `select-field`. |
| `toggle-card` | Card-sized toggle filter with a count and a check icon when pressed; the host controls the pressed state. | For a large clickable filter with a count, such as log levels; for a small chip use `toggle-pill`. |
| `user-tile` | Person tile with avatar, name, email, last seen and a button that emits `select` with the tile's value. | To pick one person from a list of recent users; for a plain name use `avatar`. |
| `view-state` | Replacement content for a data region in its loading, empty, error, preparing, stale, partial or no-access state. | Inside a region that has no data to show; `section-card` and `chart-card` use it for their non-ready states. |

### Organisms

| Component | What it does | When to use it |
| --- | --- | --- |
| `applied-filters` | Applied filters as removable pills in one group, with a Clear all link. | To show the active filters above a list or table; for one filter pill use `removable-pill`. |
| `chart-card` | Titled card that shows one data region as a chart or as its table, with a view switch, legend and state views. | For a chart with an accessible table alternative; for a card without a chart use `section-card`. |
| `condition-builder` | Builder for structured filter conditions as field, operator and value rows joined with "and", applied on Apply. | To build filter rules from an allowlisted set of fields; for a fixed set of facets use `refine-panel`. |
| `data-table` | Table with typed cells, sortable headers, row selection, row actions and a footer; it can switch to a record list below 40rem. | For tabular records that need sorting or row actions; for a few mobile rows alone use `record-list`. |
| `entity-form` | Editor for one entity with a draft copy of its values, validation on submit and a save event. | To create or edit one record in a form, often inside an `overlay-panel`. |
| `execution-graph` | Pan and zoom map of the executions in one trace, with the failed path highlighted and a turn filter. | To show the execution map of a trace; for the same nodes as an indented list use `trace-tree`. |
| `feed-card` | Ranked feed item with badges, rank, score, description and a flip to a score breakdown. | For one ranked item in a feed that explains its score. |
| `filter-bar` | Page-level bar of a date range, select filters, an optional compare toggle and refresh; each change applies at once. | Above a dashboard to filter all of its regions at once; for a draft-and-apply panel use `filter-form`. |
| `filter-form` | Draft-and-apply filter form with an Apply button, a count of unapplied changes and a bottom sheet on small screens. | For a set of filter fields that take effect only when applied; for live changes use `filter-bar`. |
| `health-score-card` | Health score with its change, four sub-score meters and a link to the scoring method. | For an overall health score with its sub-scores; for one 0 to 100 value alone use `score-ring`. |
| `heatmap` | Grid of cells shaded on one hue by value, with a gradient legend and a table of every value. | To show values across two categories, such as weekday and hour; for one ordered series use `histogram`. |
| `node-inspector` | Details of one trace node in a Preview view or a Scores view, with each selection announced to screen readers. | Beside a trace to show the selected node; for the tree itself use `trace-tree`. |
| `outcome-levels` | Funnel-like outcome levels, each with labelled boxes showing a count, share and meter. | To show outcome counts grouped into levels; for stage-by-stage drop-off use `funnel-chart`. |
| `quick-filters` | A few named segments of the same data as chips in one row, as single-select or independent toggles. | For a few views of the same data; for many filters use `filter-bar` or `refine-panel`. |
| `record-summary` | Header card for one record: h1 title, meta line, a copy button for the record ID, chips and a stats strip. | At the top of a record detail page. |
| `refine-panel` | Facet panel with checkbox, pill or segmented groups whose changes stay in a draft until "Show n results". | Inside an `overlay-panel` for many facets with counts; for a single row of filters use `filter-bar`. |
| `saved-views-menu` | Menu of saved filter views with a trigger that shows the current view or "Custom (unsaved)". | To switch between or save named filter views. |
| `scoring-guide` | Help content describing the scoring pipeline, with a simulator that scores one card from its inputs. | As help content, usually in a drawer, that explains how scores are calculated. |
| `share-breakdown` | Breakdown of a total into shares, with an optional total and change, a share bar, a legend and a partial-data note. | For a labelled parts-of-a-whole view; for a bare bar without a legend use `share-bar`. |
| `stacked-bar-chart` | Stacked columns, one per category, on a shared scale, with keyboard focus per column and a table of values. | To compare the composition of totals across categories; for one series use `bar-list` or `histogram`. |
| `trace-tree` | Indented execution tree of one trace, navigable with arrow keys, with a filter that dims non-matching rows. | To browse the nodes of a trace in their parent and child order; for timing use `waterfall-chart`. |
| `trend-chart` | Daily line chart of one or more series, with an optional average line, a bar strip and a hover readout per date. | For values over ordered daily dates; for a small inline trend use `sparkline`. |
| `turn-card` | One agent turn: the user input, a steps disclosure, the output with option chips and the scores. | For one turn in an agent session. |
| `waterfall-chart` | Timing chart of one trace on a shared time axis, with each node's bar placed at its start and sized by its duration. | To see when each trace node ran and for how long; for the tree structure use `trace-tree`. |
| `widget-detail` | Detail panel for one leaderboard widget: name, badges, suggested action, lifecycle funnel, rank histogram and engagement. | As the content of an `overlay-panel` for one leaderboard widget. |

### Templates

Each template takes one `data` object and emits `dbp-<page>:<action>` events, where `<page>` is the template name without `-template` (for example `dbp-admin:save`); it owns only transient UI state (open tab, drawer, sort, draft filters). Pages pass data in and handle the events.

| Component | What it does | When to use it |
| --- | --- | --- |
| `admin-template` | Administration page with a tab group of entity tables, field filters, an editor and a delete confirmation. Data: `header`, `tabs` (each with `columns`, `rows`, `pagination` and `labels`: complete `new`, `edit`, `save` and `deleteHeading` strings, with generic fallbacks), `forms`, `editor.saveStatus`, `toast`. Events: `tab-change`, `filters-apply`, `save` `{entity, values, mode, saveId, id}` (`id`: the row id the editor opened for in edit mode, `null` for new), `delete`, `refresh`, `page-change`. Answer every `save` by setting `editor.saveStatus` to `{state: 'saved'|'error'|'idle', saveId, message?}` with the same `saveId`; until then the editor stays open in its saving state. | For create, edit and delete of several kinds of record in one page. |
| `analytics-template` | Analytics page with an overview, agents, tools and placeholder tabs, a filter bar and a topic drill-down. Data: `header`, `filters`, `tabs`, one object per tab. Events: `tab-change`, `topic-change`, `filter-change`, `refresh`, `empty-action`. | For usage and quality metrics across agents and tools. |
| `feed-template` | Ranked feed preview with a user search, recent users, cards or table views and the scoring guide. Data: `page`, `intent`, `preview`, `previewNotice`, `directory`, `recentUsers`, `feed`, `ranking`, `guide`. Event: `preview-change` `{user}`. | To preview and explain a ranked feed for one user. |
| `leaderboard-template` | Widget leaderboard with source switch, global filters, KPI strip, signal funnel, change timeline, a sortable table and a detail drawer. Data: `page`, `source`, `filters`, `kpis` (`periodText`, the comparison period in words), `funnel`, `changes`, `table` (`filtered`: a filter is off its default, so an empty table offers Clear filters), `initial` (`selectedId`, `quickFilter`: a new page value replaces the user's choice without an event; the same value sent again keeps it). Events: `source-change` `{value}`, `filter-change` `{id, value}`, `quick-filter-change` `{value}`, `detail-change` `{id}` (`null` when the drawer closes), `clear-filters` `{}`. | To rank and compare widgets by engagement and outcome. |
| `logs-template` | Application log page with level cards, telemetry tiles, search, sort and a paged message table. Data: `header`, `level`, `query`, `levels`, `telemetry`, `table`. Events: `level-change`, `search`, `sort-change`, `page-change`, `refresh`. | For browsing and filtering a log stream by level and text. |
| `overview-template` | Dashboard overview with filters, four KPIs, a trend chart, a health score, summary cards and activity lists. Data: `header`, `filters`, `kpis`, `trend`, `health`, `summaries`, `attention`, `recent`. Events: `filter-change`, `refresh`. | As the landing dashboard for a product or team. |
| `record-detail-template` | Detail page for one conversation record with a summary, tabs for turns, tree, waterfall and graph views, node inspection and a score form. Data: `breadcrumbs`, `summary`, `lookup`, `alert`, `view`, `turn`, `turns`, `trace`, `score` (`score.status` answers a save). Events: `view-change`, `node-select`, `turn-change`, `lookup`, `score-save`, `retry`. | To inspect one agent run and record a human score for a node. |
| `records-template` | Record list page with saved views, filters (inline or in a mobile sheet), result table or cards, density and pagination. Data: `views`, `fields`, `applied`, `draft`, `chips`, `results`, `pagination`. Events: `apply` (detail `{values, source}`: `search` from the debounced search box, `apply` otherwise), `draft-change`, `view-select`, `view-save`, `page-change`, `density-change`. | To search and page through a large set of records. |
