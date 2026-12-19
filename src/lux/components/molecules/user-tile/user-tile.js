import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';
import '../../atoms/avatar/avatar.js';

// Focus ring for the action button. The platform sheet's shadow-root fallback
// has no --tw-outline-style, so outline-solid is required alongside outline-2.
const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

/**
 * Person tile for a list of recent users: avatar, name, email and last seen,
 * with a button that emits `dbp-user-tile:select` with the tile's value.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-user-tile')
export default class UserTile extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Person name shown and used for the accessible name')})
  name = '';

  @property({type: String, description: i18n.getMessage('Email or handle shown under the name')})
  email = '';

  @property({type: String, attribute: 'last-seen', description: i18n.getMessage('Last seen as an ISO date-time; other strings are shown as given')})
  lastSeen = '';

  @property({type: String, attribute: 'action-label', description: i18n.getMessage('Action button text; empty uses View feed')})
  actionLabel = '';

  @property({type: String, description: i18n.getMessage('Value sent with the select event, such as a user id')})
  value = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
      container-type: inline-size;
    }
    .tile {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 12px;
      min-width: 0;
      padding: 14px;
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-box, 12px);
    }
    .body {
      flex: 1 1 160px;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .name {
      display: block;
      min-width: 0;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .email {
      display: block;
      min-width: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .seen {
      display: flex;
      align-items: flex-start;
      gap: 4px;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .action {
      flex: none;
      align-self: center;
      margin-inline-start: auto;
    }
    @container (max-width: 39.99rem) {
      .action {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .action {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  render() {
    const name = this.name || '—';
    const custom = Boolean(this.actionLabel);
    const label = custom ? this.actionLabel : i18n.getMessage('View feed');
    // The accessible name starts with the visible label. Without a name, the label alone.
    let ariaLabel = nothing;
    if (this.name) {
      ariaLabel = custom
        ? i18n.getMessage('{0}: {1}', [label, this.name])
        : i18n.getMessage('View feed for {0}', [this.name]);
    }
    const seen = ISO_DATE.test(this.lastSeen) ? formatValue(this.lastSeen, 'datetime') : formatValue(this.lastSeen || null);
    return html`<div class="tile">
      <x-2350307-dashboar-dashboard-boilerplate-avatar name=${this.name} size="lg"></x-2350307-dashboar-dashboard-boilerplate-avatar>
      <div class="body">
        <span class="name" title=${name}>${name}</span>
        <span class="email" title=${this.email || nothing}>${this.email || '—'}</span>
        <span class="seen">
          ${icon({name: 'clock', size: 'xs'})}
          <span>${i18n.getMessage('Last seen {0}', [seen])}</span>
        </span>
      </div>
      <button
        type="button"
        class="action aiux-btn aiux-btn-soft aiux-btn-sm ${FOCUS_RING}"
        aria-label=${ariaLabel}
        @click=${() => emit(this, 'dbp-user-tile:select', {value: this.value})}
      >${label}</button>
    </div>`;
  }
}
