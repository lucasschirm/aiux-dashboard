import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {datavizTokens, markTone} from '../../shared/dataviz.js';
import '../view-state/view-state.js';

// States that keep the slotted content visible (stale and partial show it
// under a notice); every other non-ready state replaces it.
const KEEPS_CONTENT = new Set(['ready', 'stale', 'partial']);
const NOTICE_ABOVE = new Set(['stale', 'partial']);

// Heading level 1 to 6. Each level is a literal template so the tag is static.
const HEADINGS = {
  1: (content) => html`<h1 id="title" class="card-title">${content}</h1>`,
  2: (content) => html`<h2 id="title" class="card-title">${content}</h2>`,
  3: (content) => html`<h3 id="title" class="card-title">${content}</h3>`,
  4: (content) => html`<h4 id="title" class="card-title">${content}</h4>`,
  5: (content) => html`<h5 id="title" class="card-title">${content}</h5>`,
  6: (content) => html`<h6 id="title" class="card-title">${content}</h6>`
};

/**
 * Titled surface for one data region (the platform aiux-card). The header
 * carries the heading, description, a badge slot and an actions slot. The body
 * shows the default slot in the ready state and a view-state for the others.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-section-card')
export default class SectionCard extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Heading text of the card')})
  heading = '';

  @property({type: Number, attribute: 'heading-level', description: i18n.getMessage('Heading level 1 to 6 for the heading')})
  headingLevel = 2;

  @property({type: String, description: i18n.getMessage('Short line under the heading')})
  description = '';

  @property({type: String, description: i18n.getMessage('Data state: ready, loading, empty, error, stale, partial, preparing or no-access')})
  state = 'ready';

  @property({type: String, attribute: 'state-message', description: i18n.getMessage('Text shown with the state; a default is used when empty')})
  stateMessage = '';

  @property({type: String, description: i18n.getMessage('Top accent tone: success, warning, serious, error, info, neutral or primary; empty draws no accent')})
  accent = '';

  @property({type: Boolean, description: i18n.getMessage('Dashed border with no shadow, for placeholder regions')})
  dashed = false;

  @property({type: Boolean, description: i18n.getMessage('Tighter body padding')})
  compact = false;

  // True while the footer slot has slotted content, so an empty footer adds no padding.
  @state() _hasFooter = false;

  static styles = [datavizTokens, css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-width: 0;
      background: var(--color-base-100);
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
      box-shadow: var(--shadow-sm);
    }
    .card.dashed {
      border-style: dashed;
      background: transparent;
      box-shadow: none;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 20px 0;
      min-width: 0;
    }
    .compact .header {
      padding: 12px 16px 0;
    }
    .title-block {
      display: flex;
      flex: 1 1 200px;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .card-title {
      margin: 0;
      font-size: 16px;
      line-height: 22px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .description {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .side {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      max-width: 100%;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 16px 20px 20px;
    }
    .compact .body {
      padding: 12px 16px 16px;
    }
    .notice {
      min-width: 0;
    }
    /* The footer's padding lives on this div, not on ::slotted: host-page resets win over ::slotted margins.
       It is padded only while the slot has content, so an empty footer adds no space. */
    .footer {
      min-width: 0;
    }
    .footer.has-footer {
      padding: 0 20px 16px;
    }
    .compact .footer.has-footer {
      padding: 0 16px 12px;
    }
    @media (forced-colors: active) {
      .card {
        border-color: CanvasText;
      }
    }
  `];

  // Before the first render: a static footer is padded in its first paint, not after slotchange.
  // A nested slot (a host that forwards its own footer slot) is not counted here; slotchange settles it.
  willUpdate(changed) {
    if (!this._footerSeeded) {
      this._footerSeeded = true;
      this._hasFooter = Boolean(this.querySelector(':scope > [slot="footer"]:not(slot)'));
    }
    super.willUpdate?.(changed);
  }

  _onFooterSlot(event) {
    const has = event.currentTarget
      .assignedNodes({flatten: true})
      .some((node) => node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== ''));
    if (has !== this._hasFooter) this._hasFooter = has;
  }

  render() {
    const level = Math.min(6, Math.max(1, Math.trunc(Number(this.headingLevel)) || 2));
    const state = this.state || 'ready';
    const showsContent = KEEPS_CONTENT.has(state);
    const notice = NOTICE_ABOVE.has(state);
    const accentStyle = this.accent ? {borderTopWidth: '3px', borderTopColor: markTone(this.accent)} : {};
    const classes = [
      'aiux-card',
      'card',
      this.dashed ? 'aiux-card-dash dashed' : '',
      this.compact ? 'compact' : ''
    ]
      .filter(Boolean)
      .join(' ');
    const viewState = html`<x-2350307-dashboar-dashboard-boilerplate-view-state
      class="notice"
      state=${state}
      body=${this.stateMessage}
    ></x-2350307-dashboar-dashboard-boilerplate-view-state>`;
    return html`<section
      class=${classes}
      style=${styleMap(accentStyle)}
      aria-labelledby=${this.heading ? 'title' : nothing}
      aria-busy=${state === 'loading' ? 'true' : nothing}
    >
      <div class="header">
        <div class="title-block">
          ${this.heading ? HEADINGS[level](this.heading) : nothing}
          ${this.description ? html`<p class="description">${this.description}</p>` : nothing}
        </div>
        <div class="side">
          <slot name="badge"></slot>
          <slot name="actions"></slot>
        </div>
      </div>
      <div class="body">
        ${notice ? viewState : nothing}
        ${showsContent ? html`<slot></slot>` : nothing}
        ${!notice && !showsContent ? viewState : nothing}
      </div>
      <div class=${this._hasFooter ? 'footer has-footer' : 'footer'}><slot name="footer" @slotchange=${this._onFooterSlot}></slot></div>
    </section>`;
  }
}
