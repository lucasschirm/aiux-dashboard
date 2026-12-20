import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '@servicenow/aiux/aiux-components-empty-state-content';
import '@servicenow/aiux/aiux-components-alert';
import '../../atoms/status-badge/status-badge.js';
import '../../atoms/progress-meter/progress-meter.js';
import {emit} from '../../shared/events.js';

const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

/**
 * Replacement content for a data region that is not showing its data:
 * loading, empty, error, preparing, stale, partial or no access. Each state
 * has its own packaged or atom markup; the region's own controls (Retry,
 * action) emit `dbp-view-state:action`.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-view-state')
export default class ViewState extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Data state: ready, loading, empty, error, stale, partial, preparing or no-access')})
  state = 'ready';

  @property({type: String, description: i18n.getMessage('Heading for the state; a default is used when empty')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Supporting text for the state')})
  body = '';

  @property({type: String, attribute: 'action-label', description: i18n.getMessage('Label of the action button; empty hides it for empty and no-access')})
  actionLabel = '';

  @property({type: Number, description: i18n.getMessage('Preparing progress, 0 to 100; omit for none')})
  progress = null;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .stack {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
    }
    .centered {
      align-items: center;
      text-align: center;
    }
    .body {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .label {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .status-stack {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
      max-width: 100%;
    }
    .meter {
      width: 100%;
    }
    .empty {
      width: 100%;
      min-height: 160px;
    }
    .alert {
      width: 100%;
      min-width: 0;
    }
    .notice-box {
      align-items: flex-start;
      min-width: 0;
      width: 100%;
      padding: 12px 16px;
    }
    .notice-text {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .notice-title {
      font-size: 14px;
      line-height: 20px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .notice-body {
      font-size: 13px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }
    .icon-disc {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 999px;
      background: var(--color-base-200);
      color: var(--color-text-secondary);
    }
    .skeletons {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }
    .skeleton {
      height: 12px;
      border-radius: 6px;
      background: var(--color-base-300);
      animation: view-state-pulse 1.6s ease-in-out infinite;
    }
    .skeleton.w-80 {
      width: 80%;
    }
    .skeleton.w-60 {
      width: 60%;
    }
    @keyframes view-state-pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.5;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .skeleton {
        animation: none;
      }
    }
    .action {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 24px;
      padding: 0 12px;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-field, 8px);
      background: var(--color-base-100);
      color: var(--color-text-primary);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    .action:hover {
      background: var(--color-base-200);
    }
    .action:focus-visible {
      outline-style: solid;
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    /* Below the 40rem viewport breakpoint the action is a 44px target (the device, never the container). */
    @media (max-width: 39.99rem) {
      .action {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .skeleton {
        border: 1px solid CanvasText;
      }
      .action {
        forced-color-adjust: none;
        background-color: ButtonFace;
        color: ButtonText;
        border-color: ButtonBorder;
      }
      .action:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  render() {
    switch (this.state) {
      case 'loading':
        return this.renderLoading();
      case 'empty':
        return this.renderEmpty('search', i18n.getMessage('Nothing to show yet'), false);
      case 'no-access':
        return this.renderNoAccess();
      case 'error':
        return this.renderError();
      case 'preparing':
        return this.renderPreparing();
      case 'stale':
        return this.renderStale();
      case 'partial':
        return this.renderPartial();
      default:
        return nothing;
    }
  }

  renderLoading() {
    // aria-busy is left off: it tells assistive tech the region is still changing, so "Loading" was never announced.
    return html`<div class="stack" role="status" aria-live="polite">
      <div class="skeletons" aria-hidden="true">
        <div class="skeleton"></div>
        <div class="skeleton w-80"></div>
        <div class="skeleton w-60"></div>
      </div>
      <span class="sr-only">${i18n.getMessage('Loading')}</span>
      ${this.body ? html`<p class="body">${this.body}</p>` : nothing}
    </div>`;
  }

  renderEmpty(iconName, defaultHeading, isNoAccess) {
    const hasAction = Boolean(this.actionLabel) && !isNoAccess;
    return html`<aiux-empty-state-content
      class="empty"
      asset="icon"
      icon=${iconName}
      heading-text=${this.heading || defaultHeading}
      body-text=${this.body}
      ?show-action=${hasAction}
    >
      ${hasAction ? html`<button slot="action" type="button" class="action ${FOCUS_RING}" @click=${this.onAction}>${this.actionLabel}</button>` : nothing}
    </aiux-empty-state-content>`;
  }

  renderNoAccess() {
    return html`<div class="stack centered">
      <span class="icon-disc" aria-hidden="true">${icon({name: 'lock', size: 'lg'})}</span>
      <p class="label">${this.heading || i18n.getMessage("You don't have access to this view")}</p>
      ${this.body ? html`<p class="body">${this.body}</p>` : nothing}
    </div>`;
  }

  renderError() {
    const retry = this.actionLabel || i18n.getMessage('Retry');
    // eslint-disable-next-line @servicenow/aiux-a11y/error-message-has-live-region -- packaged aiux-alert-message provides role="alert"
    return html`<div class="stack">
      <aiux-alert-message
        class="alert"
        type="error"
        alert-title=${this.heading || i18n.getMessage('Could not load this data')}
        message=${this.body || i18n.getMessage('Try again in a moment.')}
      ></aiux-alert-message>
      <button type="button" class="action ${FOCUS_RING}" @click=${this.onAction}>
        ${icon({name: 'arrow-clockwise', size: 'sm'})}<span>${retry}</span>
      </button>
    </div>`;
  }

  renderPreparing() {
    const hasProgress = typeof this.progress === 'number' && Number.isFinite(this.progress);
    return html`<div class="stack">
      <div class="aiux-alert aiux-alert-info notice-box" role="status">
        ${icon({name: 'circle-info', size: 'sm'})}
        <span class="notice-text">
          <span class="notice-title">${this.heading || i18n.getMessage('Preparing data')}</span>
          <span class="notice-body">${this.body || i18n.getMessage('This view checks again automatically.')}</span>
        </span>
      </div>
      ${hasProgress
        ? html`<x-2350307-dashboar-dashboard-boilerplate-progress-meter
            class="meter"
            value=${this.progress}
            label=${this.heading || i18n.getMessage('Preparing data')}
            caption=${i18n.getMessage('Preparation progress')}
          ></x-2350307-dashboar-dashboard-boilerplate-progress-meter>`
        : nothing}
    </div>`;
  }

  renderStale() {
    return html`<div class="status-stack">
      <x-2350307-dashboar-dashboard-boilerplate-status-badge
        tone="warning"
        label=${this.heading || i18n.getMessage('Data is delayed')}
        dot
      ></x-2350307-dashboar-dashboard-boilerplate-status-badge>
      ${this.body ? html`<p class="body">${this.body}</p>` : nothing}
    </div>`;
  }

  renderPartial() {
    return html`<div class="aiux-alert aiux-alert-warning notice-box" role="status">
      ${icon({name: 'triangle-exclamation', size: 'sm'})}
      <span class="notice-text">
        <span class="notice-title">${this.heading || i18n.getMessage('Partial data')}</span>
        <span class="notice-body">${this.body || i18n.getMessage('Some rows are missing from this view.')}</span>
      </span>
    </div>`;
  }

  onAction = () => {
    emit(this, 'dbp-view-state:action', {state: this.state});
  };
}
