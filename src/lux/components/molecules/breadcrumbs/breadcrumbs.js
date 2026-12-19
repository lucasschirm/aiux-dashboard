import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';

// Focus ring for the crumb links and buttons. The platform sheet's shadow-root
// fallback has no --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Hierarchy trail. Items with an `href` are links, items with only an `id`
 * are buttons that emit `dbp-breadcrumbs:select`, and the last item is the
 * current page (`aria-current="page"`).
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-breadcrumbs')
export default class Breadcrumbs extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Trail items: label, optional href or id; the last item is the current page')})
  items = [];

  @property({type: String, description: i18n.getMessage('Accessible name of the navigation; empty uses Breadcrumb')})
  label = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
      container-type: inline-size;
    }
    ol {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-tertiary);
    }
    li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      max-width: 100%;
    }
    /* Separators come from CSS so screen readers do not read them. */
    li + li::before {
      content: '/';
      color: var(--color-border-default);
    }
    .crumb {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      max-width: 100%;
      padding: 0;
      border: 0;
      background: none;
      color: var(--color-text-secondary);
      font: inherit;
      text-decoration: none;
      cursor: pointer;
    }
    .crumb-text {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    a.crumb:hover,
    button.crumb:hover {
      text-decoration: underline;
    }
    a.crumb:focus-visible,
    button.crumb:focus-visible {
      outline-style: solid;
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    [aria-current='page'] {
      color: var(--color-text-primary);
      font-weight: 600;
    }
    /* Below the 40rem viewport breakpoint the links are 44px tall targets (the device, never the container). */
    @media (max-width: 39.99rem) {
      a.crumb,
      button.crumb {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      a.crumb,
      button.crumb {
        forced-color-adjust: none;
        background-color: Canvas;
        color: LinkText;
      }
      [aria-current='page'] {
        color: CanvasText;
      }
      a.crumb:focus-visible,
      button.crumb:focus-visible {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
    }
  `;

  render() {
    const items = Array.isArray(this.items) ? this.items : [];
    if (items.length === 0) {
      return nothing;
    }
    const navLabel = this.label || i18n.getMessage('Breadcrumb');
    return html`<nav aria-label=${navLabel}>
      <ol>
        ${items.map((item, index) => this.renderItem(item ?? {}, index === items.length - 1))}
      </ol>
    </nav>`;
  }

  renderItem(item, current) {
    const text = item.label ?? '';
    // Links from data go through safeHref(): an unsafe href renders as plain text.
    const href = safeHref(item.href);
    const classes = `crumb ${FOCUS_RING}`;
    let control;
    if (current) {
      control = href
        ? html`<a class=${classes} href=${href} aria-current="page" title=${text}><span class="crumb-text">${text}</span></a>`
        : html`<span class="crumb" aria-current="page" title=${text}><span class="crumb-text">${text}</span></span>`;
    } else if (href) {
      control = html`<a class=${classes} href=${href} title=${text}><span class="crumb-text">${text}</span></a>`;
    } else if (item.id) {
      control = html`<button
        type="button"
        class=${classes}
        title=${text}
        @click=${() => emit(this, 'dbp-breadcrumbs:select', {id: item.id})}
      >
        <span class="crumb-text">${text}</span>
      </button>`;
    } else {
      control = html`<span class="crumb" title=${text}><span class="crumb-text">${text}</span></span>`;
    }
    return html`<li>${control}</li>`;
  }
}
