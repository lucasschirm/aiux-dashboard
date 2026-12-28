# Incident list and form pages — design (approved 2026-12-24)

## Intent
An example, in the dashboard boilerplate, of list and form pages built with AIUX's packaged
components on live `incident` data. (Reading of the intent: it shows people building on the
boilerplate how to do this.)

## Goals
- `/incidents`: `aiux-list-connected` on `incident`, active incidents by default, with the
  standard filters, New, and the split-view preview button.
- `/incidents/<id>`: `aiux-record-header` and `aiux-record-form` inside `aiux-record-provider`; editable,
  with the form's UI actions (Save, Update) and a link back to the list. Opening a row or New on the list goes here.
- An "Incidents" sidebar item. The existing mock `/records` page is unchanged.

- Links to other records (e.g. Caller) open the classic form in a new tab.

## Non-goals
Related lists, attachments, sample incident data, custom ACLs.

The activity stream and compose box that the packaged form shows on its Notes tab are kept (decided 2026-12-28).

## Constraints
- Permissions are the instance's table ACLs.
- Exception to the "static mock only" page rule; record it in `docs/pages/conventions.md`.
- No Storybook page stories: mocking the list and record data is out of scope. Verify with
  `pnpm build`, lint, unit tests and the real-app smoke (`pnpm run test:app`); note the
  exception next to the rule.

## Approaches
- **A (chosen): live, packaged list and form.** Real filtering, paging and saving; needs an instance.
- **B: sample data with the dashboard's own table and form.** Runs without an instance, but shows
  nothing about AIUX list/form and only simulates saving.

## Left to the builder
File layout under `src/lux/pages/incidents/`, how list filter state is kept in the URL, and what
the form page does after saving a new record.
