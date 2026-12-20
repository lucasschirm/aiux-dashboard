import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';

// A container-type: inline-size box has no intrinsic inline size. Inside an inline-flex
// (shrink-to-fit) parent it collapses to 0px and its text wraps one letter per line.
// Wrapper roots also set contain-intrinsic-inline-size: 20rem, so they keep a real width.
const TAG_PREFIX = 'x-2350307-dashboar-dashboard-boilerplate-';
// Components whose default story is legitimately tall: only a height floor applies.
const TALL = new Set([
  'activity-list', 'widget-detail', 'scoring-guide', 'refine-panel', 'feed-card',
  'entity-form', 'outcome-levels', 'condition-builder', 'turn-card', 'record-summary',
  'cascade-select'
]);
// filter-form is not in the tall set: at 320px in an inline-flex parent it renders its
// 40px mobile trigger, so only the short-height bound applies.
const COMPONENTS = [
  ['multi-select', 'components-molecules-multi-select--default'],
  ['toggle-card', 'components-molecules-toggle-card--level'],
  ['select-field', 'components-molecules-select-field--default'],
  ['search-field', 'components-molecules-search-field--default'],
  ['tag-input', 'components-molecules-tag-input--default'],
  ['record-summary', 'components-organisms-record-summary--default'],
  ['breadcrumbs', 'components-molecules-breadcrumbs--default'],
  ['quick-filters', 'components-organisms-quick-filters--default'],
  ['user-tile', 'components-molecules-user-tile--default'],
  ['applied-filters', 'components-organisms-applied-filters--default'],
  ['id-lookup', 'components-molecules-id-lookup--default'],
  ['activity-list', 'components-molecules-activity-list--default'],
  ['combobox', 'components-molecules-combobox--default'],
  ['text-field', 'components-molecules-text-field--default'],
  ['widget-detail', 'components-organisms-widget-detail--default'],
  ['scoring-guide', 'components-organisms-scoring-guide--default'],
  ['view-state', 'components-molecules-view-state--default'],
  ['saved-views-menu', 'components-organisms-saved-views-menu--default'],
  ['refine-panel', 'components-organisms-refine-panel--default'],
  ['feed-card', 'components-organisms-feed-card--default'],
  ['pagination', 'components-molecules-pagination--default'],
  ['funnel-chart', 'components-molecules-funnel-chart--default'],
  ['cascade-select', 'components-molecules-cascade-select--default'],
  ['entity-form', 'components-organisms-entity-form--default'],
  ['label-value-list', 'components-molecules-label-value-list--grid'],
  ['bar-list', 'components-molecules-bar-list--default'],
  ['filter-form', 'components-organisms-filter-form--default'],
  ['outcome-levels', 'components-organisms-outcome-levels--default'],
  ['condition-builder', 'components-organisms-condition-builder--default'],
  ['turn-card', 'components-organisms-turn-card--default'],
];

for (const [name, id] of COMPONENTS) {
  test(`${name} keeps its width in an inline-flex parent`, async ({page}) => {
    await openStory(page, id, {width: 1280});
    const tag = `${TAG_PREFIX}${name}`;
    await page.evaluate(async (selector) => {
      const el = document.querySelector(selector);
      const wrap = document.createElement('div');
      wrap.style.display = 'inline-flex';
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
      await el.updateComplete;
    }, tag);
    const box = await page.locator(tag).boundingBox();
    expect(box.width).toBeGreaterThan(40);
    // Short components must stay short; content-tall stories only prove they are not 0px.
    if (TALL.has(name)) {
      expect(box.height).toBeGreaterThan(100);
    } else {
      expect(box.height).toBeLessThan(200);
    }
  });
}
