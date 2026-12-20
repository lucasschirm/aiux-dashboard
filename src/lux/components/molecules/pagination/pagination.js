import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

// Focus ring for the page controls. The platform sheet's shadow-root fallback
// has no --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';
const WINDOW = 5;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// Up to five page numbers centred on the current page, inside 1..total.
function pageWindow(total, current) {
  const size = Math.min(WINDOW, total);
  const start = Math.max(1, Math.min(current - 2, total - size + 1));
  return Array.from({length: size}, (_, index) => start + index);
}

/**
 * Page navigation for a list or table. `numbered` shows First, Previous, up to
 * five page numbers, Next and Last; below the 40rem tablet breakpoint only
 * Previous, the current page and Next stay visible. `simple` shows First,
 * Previous and Next as text. Bounds use aria-disabled, so the focused control
 * stays in place and emits nothing.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-pagination')
export default class Pagination extends AIUXElement {
  @property({type: Number, description: i18n.getMessage('Current page, starting at 1')})
  page = 1;

  @property({type: Number, attribute: 'page-count', description: i18n.getMessage('Total number of pages, at least 1')})
  pageCount = 1;

  @property({type: Number, attribute: 'page-size', description: i18n.getMessage('Rows per page; shown in the select when page-sizes is set')})
  pageSize = 25;

  @property({type: Array, attribute: 'page-sizes', description: i18n.getMessage('Rows-per-page options; empty hides the select')})
  pageSizes = [];

  @property({type: String, description: i18n.getMessage('Mode: numbered or simple')})
  mode = 'numbered';

  @property({type: String, description: i18n.getMessage('Visible summary; empty shows Page n of m')})
  summary = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .size {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
    }
    .size-select {
      width: 72px;
    }
    .summary {
      min-width: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .group {
      margin-inline-start: auto;
    }
    .flip {
      display: inline-flex;
    }
    :dir(rtl) .flip {
      transform: scaleX(-1);
    }
    .btn[aria-disabled='true'] {
      opacity: 0.45;
      cursor: not-allowed;
    }
    /* Narrow containers drop the wide layout (layout only, so it stays a container query). */
    @container (max-width: 39.99rem) {
      .wide {
        display: none;
      }
    }
    /* Touch targets follow the viewport, never the container: a narrow desktop column keeps desktop heights. */
    @media (max-width: 39.99rem) {
      .btn,
      .size-select {
        min-height: 44px;
      }
      .btn {
        min-width: 44px;
      }
    }
    /* The current page also differs by weight and an inset outline, not colour alone. */
    .btn[aria-current='page'] {
      font-weight: 700;
      box-shadow: inset 0 0 0 1px var(--color-text-primary);
    }
    /* The current page is a persistent selection: SelectedItem, never Highlight.
       It opts out of forced-colour adjustment and sets every colour it uses. */
    @media (forced-colors: active) {
      .btn {
        border: 1px solid ButtonBorder;
      }
      .btn:focus-visible {
        outline-color: Highlight;
      }
      .btn[aria-disabled='true'] {
        opacity: 1;
        color: GrayText;
      }
      .btn[aria-current='page'] {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
        box-shadow: inset 0 0 0 1px SelectedItemText;
        outline-color: Highlight;
      }
    }
  `;

  get totalPages() {
    const total = Math.floor(Number(this.pageCount));
    return Number.isFinite(total) && total > 1 ? total : 1;
  }

  get currentPage() {
    const current = Math.floor(Number(this.page));
    return clamp(Number.isFinite(current) ? current : 1, 1, this.totalPages);
  }

  render() {
    const total = this.totalPages;
    const current = this.currentPage;
    const sizes = (Array.isArray(this.pageSizes) ? this.pageSizes : [])
      .map(Number)
      .filter((size) => Number.isFinite(size) && size > 0);
    const summary = this.summary
      || i18n.getMessage('Page {0} of {1}', [formatValue(current, 'integer'), formatValue(total, 'integer')]);
    return html`<div class="root"><nav aria-label=${i18n.getMessage('Pagination')}>
      <div class="bar">
        ${sizes.length ? this.renderSize(sizes) : nothing}
        <span class="summary" aria-live="polite">${summary}</span>
        ${this.mode === 'simple' ? this.renderSimple(total, current) : this.renderNumbered(total, current)}
      </div>
    </nav></div>`;
  }

  renderSize(sizes) {
    return html`<label class="size">
      <span>${i18n.getMessage('Rows per page')}</span>
      <select
        class="aiux-select aiux-select-sm size-select ${FOCUS_RING}"
        @change=${(event) => this.handleSize(event)}
      >
        ${sizes.map((size) => html`<option value=${size} ?selected=${size === Number(this.pageSize)}>${formatValue(size, 'integer')}</option>`)}
      </select>
    </label>`;
  }

  renderNumbered(total, current) {
    return html`<div class="aiux-join group">
      ${this.navButton({label: i18n.getMessage('First page'), text: i18n.getMessage('First'), target: 1, disabled: current === 1, wide: true})}
      ${this.navButton({label: i18n.getMessage('Previous page'), iconName: 'chevron-left', target: current - 1, disabled: current === 1})}
      ${pageWindow(total, current).map((page) => this.pageButton(page, page === current))}
      ${this.navButton({label: i18n.getMessage('Next page'), iconName: 'chevron-right', target: current + 1, disabled: current === total})}
      ${this.navButton({label: i18n.getMessage('Last page'), text: i18n.getMessage('Last'), target: total, disabled: current === total, wide: true})}
    </div>`;
  }

  renderSimple(total, current) {
    return html`<div class="aiux-join group">
      ${this.navButton({label: i18n.getMessage('First page'), text: i18n.getMessage('First'), target: 1, disabled: current === 1, wide: true})}
      ${this.navButton({label: i18n.getMessage('Previous page'), text: i18n.getMessage('Previous'), target: current - 1, disabled: current === 1})}
      ${this.navButton({label: i18n.getMessage('Next page'), text: i18n.getMessage('Next'), target: current + 1, disabled: current === total})}
      ${this.navButton({label: i18n.getMessage('Last page'), text: i18n.getMessage('Last'), target: total, disabled: current === total, wide: true})}
    </div>`;
  }

  navButton({label, text, iconName, target, disabled, wide = false}) {
    return html`<button
      type="button"
      class="aiux-btn aiux-btn-sm btn ${FOCUS_RING} ${wide ? 'wide' : ''}"
      aria-label=${label}
      aria-disabled=${disabled ? 'true' : nothing}
      @click=${() => this.go(target)}
    >${iconName ? html`<span class="flip">${icon({name: iconName, size: 'sm'})}</span>` : text}</button>`;
  }

  pageButton(page, isCurrent) {
    const text = formatValue(page, 'integer');
    return html`<button
      type="button"
      class="aiux-btn aiux-btn-sm btn ${FOCUS_RING} ${isCurrent ? 'aiux-btn-active' : 'wide'}"
      aria-label=${i18n.getMessage('Page {0}', [text])}
      aria-current=${isCurrent ? 'page' : nothing}
      @click=${() => this.go(page)}
    >${text}</button>`;
  }

  // Targets outside the range clamp to the current page, so bounds emit nothing.
  go(target) {
    const next = clamp(target, 1, this.totalPages);
    if (next === this.currentPage) {
      return;
    }
    emit(this, 'dbp-pagination:page-change', {page: next});
  }

  handleSize(event) {
    emit(this, 'dbp-pagination:page-size-change', {pageSize: Number(event.target.value)});
  }
}
