import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../breadcrumbs/breadcrumbs.js';

/**
 * Top of a page: a breadcrumb trail or eyebrow, the page heading (h1), an
 * optional lead and caption, badges beside the title and actions on the right.
 * Below the 40rem tablet breakpoint the actions stack full width.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-page-header')
export default class PageHeader extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Small label above the heading; hidden when breadcrumbs are set')})
  eyebrow = '';

  @property({type: Array, description: i18n.getMessage('Breadcrumb trail of label and href; replaces the eyebrow')})
  breadcrumbs = [];

  @property({type: String, description: i18n.getMessage('Page heading, rendered as h1')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Summary paragraph under the heading')})
  lead = '';

  @property({type: String, description: i18n.getMessage('Small metadata line, such as data freshness')})
  caption = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    /* The container is the inner root, so the @container rule below can query it. A container has no content width,
       so the fallback keeps the host from collapsing in a shrink-to-fit parent. */
    .root {
      min-width: 0;
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      min-width: 0;
    }
    .intro {
      display: flex;
      flex: 1 1 420px;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .eyebrow {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-text-tertiary);
    }
    .title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    h1 {
      margin: 0;
      font-size: 28px;
      line-height: 34px;
      font-weight: 650;
      letter-spacing: -0.02em;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
      min-width: 0;
    }
    .lead {
      margin: 0;
      max-width: 72ch;
      font-size: 14px;
      line-height: 21px;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .caption {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    /* Phone width: 24px title, actions stack full width (44px targets). */
    @container (max-width: 39.99rem) {
      h1 {
        font-size: 24px;
        line-height: 30px;
      }
      .actions {
        flex-direction: column;
        align-items: stretch;
        width: 100%;
      }
      .actions ::slotted(*) {
        width: 100%;
      }
    }
  `;

  render() {
    const crumbs = Array.isArray(this.breadcrumbs) ? this.breadcrumbs : [];
    return html`<div class="root"><div class="header">
      <div class="intro">
        ${crumbs.length > 0
          ? html`<x-2350307-dashboar-dashboard-boilerplate-breadcrumbs .items=${crumbs}></x-2350307-dashboar-dashboard-boilerplate-breadcrumbs>`
          : this.eyebrow
            ? html`<p class="eyebrow">${this.eyebrow}</p>`
            : nothing}
        <div class="title-row">
          ${this.heading ? html`<h1>${this.heading}</h1>` : nothing}
          <slot name="badges"></slot>
        </div>
        ${this.lead ? html`<p class="lead">${this.lead}</p>` : nothing}
        ${this.caption ? html`<p class="caption">${this.caption}</p>` : nothing}
      </div>
      <div class="actions">
        <slot name="actions"></slot>
      </div>
    </div></div>`;
  }
}
