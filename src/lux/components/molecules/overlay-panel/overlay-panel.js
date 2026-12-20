import {html, css, isServer, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {FocusTrapController} from '@servicenow/aiux/aiux-controllers';
import '../../atoms/icon-button/icon-button.js';
import {emit} from '../../shared/events.js';

// Below this viewport width the auto placement uses the bottom sheet.
const SHEET_QUERY = '(max-width: 39.99rem)';

// Native controls and anything made focusable with tabindex.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

// Focusable elements in document order: each node, then its shadow tree, then its light children.
function deepFocusables(nodes, out = []) {
  for (const node of nodes) {
    if (!(node instanceof Element)) continue;
    if (node.matches(FOCUSABLE)) out.push(node);
    if (node.shadowRoot) deepFocusables([...node.shadowRoot.children], out);
    deepFocusables([...node.children], out);
  }
  return out;
}

/**
 * Side panel built on a native modal `<dialog>`. `end` is a drawer, `bottom`
 * a sheet with a grip, `center` a dialog-sized box. The host owns `open`: Escape,
 * a scrim click and the close button emit `dbp-overlay-panel:close` with a reason
 * and the host sets `open` to false. A native close the component did not request
 * (a script calling dialog.close(), or a second Escape without user activation) emits
 * the same event with reason `escape` and sets `open` to false, so the next `open=true` reopens it.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-overlay-panel')
export default class OverlayPanel extends AIUXElement {
  @property({type: Boolean, description: i18n.getMessage('Shows the panel as a modal dialog')})
  open = false;

  @property({type: String, description: i18n.getMessage('Placement: end (drawer), bottom (sheet), center or auto')})
  placement = 'auto';

  @property({type: String, description: i18n.getMessage('Visible panel heading, also the accessible name')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Optional text under the heading')})
  description = '';

  @property({type: String, attribute: 'close-label', description: i18n.getMessage('Accessible name of the close button; empty means Close')})
  closeLabel = '';

  @state() _narrow = false;

  @state() _hasFooter = false;

  // True while the body overflows; only then is it a labelled, focusable scroll region.
  @state() _scrollable = false;

  _resizeObserver = null;

  // Where the current pointer press started; a scrim click needs the press to start there too.
  _pressedOnScrim = false;

  // Visual order: header-extra, close, body, slotted content, footer. The controller
  // only searches inside containers, so a focusable container element would be
  // skipped; the collector includes each element and descends into shadow roots.
  _trap = new FocusTrapController(this, {
    getContainers: () => this._roots(),
    getFocusableElements: () => deepFocusables(this._roots())
  });

  _mql = null;

  _onMqlChange = () => {
    this._narrow = Boolean(this._mql?.matches);
  };

  connectedCallback() {
    super.connectedCallback();
    if (!isServer && !this._mql) {
      this._mql = window.matchMedia(SHEET_QUERY);
      this._mql.addEventListener('change', this._onMqlChange);
      this._narrow = this._mql.matches;
    }
  }

  firstUpdated() {
    if (!isServer && 'ResizeObserver' in window) {
      this._resizeObserver = new ResizeObserver(() => this._measure());
      this._resizeObserver.observe(this.renderRoot.querySelector('.body'));
      this._observeAssigned();
    }
    this._measure();
  }

  disconnectedCallback() {
    this._mql?.removeEventListener('change', this._onMqlChange);
    this._mql = null;
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    super.disconnectedCallback();
  }

  _measure() {
    const body = this.renderRoot?.querySelector?.('.body');
    if (!body) return;
    const scrollable = body.scrollHeight > body.clientHeight + 1;
    if (scrollable !== this._scrollable) this._scrollable = scrollable;
  }

  // Content that grows inside the body does not resize the body, so observe the slotted elements too.
  _observeAssigned() {
    if (!this._resizeObserver) return;
    this._resizeObserver.disconnect();
    this._resizeObserver.observe(this.renderRoot.querySelector('.body'));
    for (const el of this.renderRoot.querySelector('slot:not([name])').assignedElements({flatten: true})) {
      this._resizeObserver.observe(el);
    }
  }

  _onBodySlot() {
    this._observeAssigned();
    this._measure();
  }

  updated(changed) {
    super.updated(changed);
    if (!changed.has('open') || isServer) return;
    const dialog = this.renderRoot.querySelector('dialog');
    if (!dialog) return;
    if (this.open) {
      // Activate before showModal(): showModal focuses the dialog, so the trap
      // must record the opener first to restore focus to it on close.
      this._trap.activate();
      if (!dialog.open) dialog.showModal();
      this._measure();
    } else {
      this._trap.deactivate();
      if (dialog.open) dialog.close();
    }
  }

  // The native dialog closed without the host setting `open` to false: a second Escape without user
  // activation (cancel is not cancelable then) or a script calling dialog.close(). The close is a request,
  // like Escape: emit it, and resync `open` to the closed dialog so a later open=true reopens it.
  _onDialogClose(event) {
    // A host close (open false) leaves the dialog closed with open already false: nothing to report.
    // The close event is queued, so a host reopen that landed first leaves dialog.open true: also nothing.
    const dialog = this.renderRoot.querySelector('dialog');
    if (event.target !== dialog || dialog.open || !this.open) return;
    this.open = false;
    this._requestClose('escape');
  }

  get resolvedPlacement() {
    if (this.placement === 'end' || this.placement === 'bottom' || this.placement === 'center') {
      return this.placement;
    }
    return this._narrow ? 'bottom' : 'end';
  }

  _requestClose(reason) {
    emit(this, 'dbp-overlay-panel:close', {reason});
  }

  // Top-level nodes in visual order. The close button is the icon-button element; its
  // shadow button is found by the collector.
  _roots() {
    const root = this.renderRoot;
    if (!root?.querySelector) return [];
    const assigned = (name) =>
      (name
        ? root.querySelector(`slot[name="${name}"]`)
        : root.querySelector('slot:not([name])')
      )?.assignedElements({flatten: true}) ?? [];
    return [
      ...assigned('header-extra'),
      root.querySelector('.close'),
      root.querySelector('.body'),
      ...assigned(''),
      ...assigned('footer')
    ].filter(Boolean);
  }

  // Escape: the native dialog would close itself; the host decides instead.
  _onCancel(event) {
    event.preventDefault();
    this._requestClose('escape');
  }

  // A press that starts on the dialog box itself (outside the panel) can become a scrim click.
  _onPointerDown(event) {
    this._pressedOnScrim = event.target === event.currentTarget;
  }

  // The dialog box is the full-viewport layer, so a click whose target is the
  // dialog and whose press also started on it landed on the scrim. A press that
  // starts inside the panel and is released on the scrim (drag) does not close.
  _onDialogClick(event) {
    const scrim = this._pressedOnScrim && event.target === event.currentTarget;
    this._pressedOnScrim = false;
    if (scrim) this._requestClose('scrim');
  }

  _onFooterSlot(event) {
    this._hasFooter = event.target.assignedNodes({flatten: true}).length > 0;
  }

  static styles = css`
    :host {
      display: block;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    :focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    dialog.ovp {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--color-base-content);
      overflow: hidden;
    }
    dialog.ovp[open] {
      display: block;
    }
    /* Scrim darkens the page in both themes, matching aiux-dialog. */
    dialog.ovp::backdrop {
      background: var(--modal-backdrop, color-mix(in oklab, black 50%, transparent));
      animation: ovp-fade var(--duration-sm) linear;
    }
    .panel {
      position: absolute;
      display: flex;
      flex-direction: column;
      min-width: 0;
      max-width: 100%;
      background: var(--color-base-100);
      color: var(--color-base-content);
      box-shadow: 0 12px 32px color-mix(in oklab, black 30%, transparent);
    }
    /* Drawer: edge-anchored, full height, slides in from the end edge. */
    .panel.end {
      inset-block: 0;
      inset-inline-end: 0;
      width: min(520px, 100%);
      border-inline-start: 1px solid var(--color-border-subtle);
      animation: ovp-enter-end var(--duration-2xl) var(--ease-enter);
    }
    .panel.end:dir(rtl) {
      animation-name: ovp-enter-end-rtl;
    }
    /* Sheet: full width, rises from the bottom with a grip. */
    .panel.bottom {
      inset-inline: 0;
      bottom: 0;
      max-height: 88%;
      border-radius: 20px 20px 0 0;
      animation: ovp-enter-bottom var(--duration-2xl) var(--ease-enter);
    }
    /* Centre: the transform moves on --ease-enter; the opacity fades on its own linear curve. */
    .panel.center {
      top: 50%;
      left: 50%;
      width: min(560px, calc(100% - 32px));
      max-height: 88%;
      border-radius: 20px;
      transform: translate(-50%, -50%);
      animation:
        ovp-rise-center var(--duration-lg) var(--ease-enter),
        ovp-fade var(--duration-sm) linear;
    }
    .grip {
      flex-shrink: 0;
      width: 40px;
      height: 4px;
      border-radius: 999px;
      background: var(--color-border-default);
      margin: 10px auto 4px;
    }
    .head {
      display: flex;
      flex-shrink: 0;
      align-items: flex-start;
      gap: 12px;
      padding: 20px 20px 16px;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .title-block {
      flex: 1;
      min-width: 0;
    }
    .title {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .description {
      margin: 4px 0 0;
      font-size: 0.8125rem;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .head-extra {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
    /* Only the body scrolls: header and footer stay in view, tall content scrolls inside. */
    .body {
      flex: 1 1 auto;
      min-height: 4rem;
      overflow: auto;
      overscroll-behavior: contain;
      padding: 20px;
      /* Matches the padding above: slotted content can bleed out to the body edge with negative margins. */
      --dbp-overlay-pad: 20px;
      /* Slotted content that scrolls its own groups: a scroll container, and the inset that keeps its focus rings whole. */
      --dbp-overlay-region-overflow: auto;
      --dbp-overlay-region-ring: 4px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    /* Slotted content keeps its height by default; content that fills the body sets --dbp-overlay-item-shrink: 1. */
    ::slotted(:not([slot])) {
      flex-shrink: var(--dbp-overlay-item-shrink, 0);
    }
    .foot {
      display: flex;
      flex-shrink: 0;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      padding: 16px 20px;
      border-top: 1px solid var(--color-border-subtle);
    }
    .foot[hidden] {
      display: none;
    }
    /* Header and footer actions come from the page: a plain button style that the
       page's own styles override (outer styles win over ::slotted). */
    ::slotted(:is(button, a)) {
      display: inline-flex;
      align-items: center;
      min-height: 2.25rem;
      padding: 0 12px;
      text-decoration: none;
      border: 1px solid var(--color-border-default);
      border-radius: 8px;
      background: var(--color-base-100);
      color: var(--color-base-content);
      font: inherit;
      font-size: 0.875rem;
      cursor: pointer;
    }
    ::slotted(.aiux-btn-primary) {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: var(--color-base-100);
    }
    ::slotted(:is(button, a):focus-visible) {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    @media (max-width: 39.99rem) {
      ::slotted(:is(button, a)) {
        min-height: 44px;
      }
    }
    @keyframes ovp-fade {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes ovp-enter-end {
      from {
        transform: translateX(var(--slide-offset-lg, 100px));
      }
      to {
        transform: translateX(0);
      }
    }
    @keyframes ovp-enter-end-rtl {
      from {
        transform: translateX(calc(var(--slide-offset-lg, 100px) * -1));
      }
      to {
        transform: translateX(0);
      }
    }
    @keyframes ovp-enter-bottom {
      from {
        transform: translateY(var(--slide-offset-lg, 100px));
      }
      to {
        transform: translateY(0);
      }
    }
    @keyframes ovp-rise-center {
      from {
        transform: translate(-50%, -50%) scale(var(--scale-down-sm, 0.95));
      }
      to {
        transform: translate(-50%, -50%) scale(1);
      }
    }
    /* Reduced motion: the panel and scrim fade only (expressive motion). */
    @media (prefers-reduced-motion: reduce) {
      dialog.ovp::backdrop,
      .panel.end,
      .panel.end:dir(rtl),
      .panel.bottom,
      .panel.center {
        animation: ovp-fade var(--duration-xs) linear;
      }
    }
    @media (forced-colors: active) {
      .panel {
        border: 1px solid CanvasText;
      }
      .grip {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `;

  /* eslint-disable @servicenow/aiux-a11y/click-events-have-key-events -- Escape is handled by the native cancel event; the click only detects a press on the scrim */
  render() {
    const placement = this.resolvedPlacement;
    const closeLabel = this.closeLabel || i18n.getMessage('Close');
    return html`
      <dialog
        class="ovp"
        aria-modal="true"
        aria-labelledby="title"
        @cancel=${this._onCancel}
        @close=${this._onDialogClose}
        @pointerdown=${this._onPointerDown}
        @click=${this._onDialogClick}
      >
        <div class="panel ${placement}">
          ${placement === 'bottom' ? html`<div class="grip" aria-hidden="true"></div>` : nothing}
          <header class="head">
            <div class="title-block">
              <h2 id="title" class="title">${this.heading}</h2>
              ${this.description ? html`<p class="description">${this.description}</p>` : nothing}
            </div>
            <div class="head-extra"><slot name="header-extra"></slot></div>
            <x-2350307-dashboar-dashboard-boilerplate-icon-button
              class="close"
              icon="close"
              label=${closeLabel}
              variant="ghost"
              size="sm"
              @dbp-icon-button:click=${() => this._requestClose('button')}
            ></x-2350307-dashboar-dashboard-boilerplate-icon-button>
          </header>
          <div
            class="body"
            role=${this._scrollable ? 'region' : nothing}
            aria-labelledby=${this._scrollable ? 'title' : nothing}
            tabindex=${this._scrollable ? '0' : nothing}
          ><slot @slotchange=${this._onBodySlot}></slot></div>
          <div class="foot" ?hidden=${!this._hasFooter}>
            <slot name="footer" @slotchange=${this._onFooterSlot}></slot>
          </div>
        </div>
      </dialog>
    `;
  }
  /* eslint-enable @servicenow/aiux-a11y/click-events-have-key-events */
}
