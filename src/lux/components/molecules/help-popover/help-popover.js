import {html, css, nothing} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-sn-popover';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../atoms/icon-button/icon-button.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';

// Panel width per size; the panel also shrinks to fit a 320px viewport.
const PANEL_WIDTH = {xs: 240, sm: 320};

/**
 * Help button that opens a short explanation ("how is this calculated") in a
 * popover. The trigger is an icon button; Escape and outside clicks close the
 * popover and focus returns to the trigger.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-help-popover')
export default class HelpPopover extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Popover heading and the first line of help text')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Explanation text shown in the popover')})
  body = '';

  @property({type: String, attribute: 'link-label', description: i18n.getMessage('Text of the optional link under the body')})
  linkLabel = '';

  @property({type: String, description: i18n.getMessage('URL of the optional link under the body')})
  href = '';

  @property({type: String, attribute: 'trigger-label', description: i18n.getMessage('Accessible name of the help button; empty means Help')})
  triggerLabel = '';

  @property({type: String, description: i18n.getMessage('Panel width: xs (240px) or sm (320px)')})
  size = 'xs';

  // Shows the popover open. It stays in sync: when the user opens or closes it, the host
  // sets this property to match, so setting it to true again reopens the popover.
  @property({type: Boolean, description: i18n.getMessage('Shows the popover open; kept in sync when the user opens or closes it')})
  open = false;

  @property({type: Boolean, attribute: 'show-label', description: i18n.getMessage('Shows the trigger label as visible text next to the icon')})
  showLabel = false;

  @query('aiux-sn-popover')
  _popover;

  // Mirrors the popover's open state so the trigger's aria-expanded is set on the real button.
  @state() _open = false;

  static styles = css`
    :host {
      display: inline-block;
      max-width: 100%;
      vertical-align: middle;
    }
    /* The popover host wraps the trigger; without this it sizes to a long label. */
    aiux-sn-popover {
      display: inline-block;
      max-width: 100%;
    }
    /* Labelled trigger: a native button in this shadow root. */
    .hp-trigger {
      max-width: 100%;
    }
    .hp-trigger span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    .hp-trigger:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Touch target: 44px tall below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      button.aiux-btn {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .hp-trigger {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  updated(changed) {
    super.updated(changed);
    // Only a change of the `open` property drives the popover, so a user's own
    // open or close is not reverted by re-renders.
    if (changed.has('open') && this._popover && this._popover.opened !== this.open) {
      this._popover.opened = this.open;
    }
  }

  _onOpened() {
    this.open = true;
    this._open = true;
    emit(this, 'dbp-help-popover:open', {});
  }

  _onClosed() {
    this.open = false;
    this._open = false;
    emit(this, 'dbp-help-popover:close', {});
  }

  render() {
    const width = PANEL_WIDTH[this.size === 'sm' ? 'sm' : 'xs'];
    const label = this.triggerLabel || i18n.getMessage('Help');
    // The popover moves its content into a page-level panel, so the content
    // carries its own styles in a <style> element that moves with it.
    return html`
      <aiux-sn-popover
        placement="bottom-start"
        .configAria=${{panel: {'aria-label': this.heading || label}}}
        heading=${this.heading || nothing}
        @aiux-sn-popover:opened=${this._onOpened}
        @aiux-sn-popover:closed=${this._onClosed}
      >
        ${this.showLabel
          ? html`<button
              slot="trigger"
              type="button"
              class="hp-trigger aiux-btn aiux-btn-sm aiux-btn-ghost"
              aria-haspopup="dialog"
              aria-expanded=${this._open ? 'true' : 'false'}
            >
              ${icon({name: 'circle-question', size: 'sm'})}
              <span title=${label}>${label}</span>
            </button>`
          : html`<x-2350307-dashboar-dashboard-boilerplate-icon-button
              slot="trigger"
              icon="circle-question"
              label=${label}
              variant="ghost"
              size="sm"
              haspopup="dialog"
              .expanded=${this._open}
            ></x-2350307-dashboar-dashboard-boilerplate-icon-button>`}
        <div slot="content" class="hp-content" style="--hp-width: ${width}px">
          <style>
            .hp-content {
              display: flex;
              flex-direction: column;
              gap: 8px;
              width: min(var(--hp-width), calc(100vw - 48px));
              font-size: 13px;
              line-height: 1.5;
            }
            .hp-body {
              margin: 0;
              color: var(--color-text-secondary);
              overflow-wrap: anywhere;
            }
            .hp-link {
              align-self: flex-start;
              color: var(--color-primary);
              font-weight: 500;
              text-decoration: underline;
              overflow-wrap: anywhere;
            }
            .hp-link:focus-visible {
              outline: 2px solid var(--color-primary);
              outline-offset: 2px;
            }
            @media (max-width: 39.99rem) {
              .hp-link {
                min-height: 44px;
                display: inline-flex;
                align-items: center;
              }
            }
          </style>
          ${this.body ? html`<p class="hp-body">${this.body}</p>` : nothing}
          ${safeHref(this.href) && this.linkLabel
            ? html`<a class="hp-link" href=${safeHref(this.href)}>${this.linkLabel}</a>`
            : nothing}
        </div>
      </aiux-sn-popover>
    `;
  }
}
