import {html, css, isServer, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '../../molecules/section-card/section-card.js';
import '../../molecules/label-value-list/label-value-list.js';
import '../../atoms/status-badge/status-badge.js';

// How long the "Copied" announcement stays before it is cleared.
const STATUS_MS = 3000;
// Values longer than this are shortened on the button: first 8, an ellipsis, last 4.
const SHORT_OVER = 14;

const shorten = (value) => (value.length > SHORT_OVER ? `${value.slice(0, 8)}…${value.slice(-4)}` : value);

/**
 * Header card for one record: an h1 title, a meta line, a copy button for the
 * record ID (announced through a status region), chips and a stats strip.
 * The button shows a shortened ID and copies the full value. Copying uses the
 * clipboard API where the page allows it and reports failure in the same status region.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-record-summary')
export default class RecordSummary extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Record title, shown as the h1; empty shows Untitled record')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Meta line under the title, such as owner and dates')})
  meta = '';

  @property({type: String, attribute: 'copy-value', description: i18n.getMessage('Value the copy button writes to the clipboard; empty hides the button')})
  copyValue = '';

  @property({type: String, attribute: 'copy-label', description: i18n.getMessage('What the copied value is, read out after copying, for example conversation sys_id')})
  copyLabel = '';

  @property({type: Array, description: i18n.getMessage('Chips as {tone, label} objects')})
  chips = [];

  @property({type: Array, description: i18n.getMessage('Stats strip as label-value-list items {label, value, format?, valueText?, tone?}')})
  stats = [];

  @state()
  copyStatus = '';

  #statusTimer = 0;

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
      container-type: inline-size;
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
    }
    .titles {
      display: flex;
      flex: 1 1 240px;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .title {
      margin: 0;
      font-size: 24px;
      line-height: 30px;
      font-weight: 650;
      letter-spacing: -0.02em;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .meta {
      margin: 0;
      font-size: 13px;
      line-height: 18px;
      color: var(--color-text-secondary);
      overflow-wrap: anywhere;
    }
    .copy-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      max-width: 100%;
      min-width: 0;
    }
    .copy {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      min-height: 28px;
      margin: 0;
      padding: 4px 10px;
      border: 1px solid var(--color-border-default);
      border-radius: var(--radius-field, 8px);
      background: var(--color-surface-subtle, transparent);
      color: var(--color-text-primary);
      font: inherit;
      font-size: 12px;
      line-height: 16px;
      cursor: pointer;
    }
    .copy:hover {
      background: var(--color-surface-hover, transparent);
    }
    .copy:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    .copy-id {
      font-family: var(--font-mono);
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .copy svg {
      flex: none;
    }
    .status {
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    .stats {
      padding-top: 14px;
      border-top: 1px solid var(--color-border-subtle);
      min-width: 0;
    }
    /* Touch target: 44px below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      .copy {
        min-height: 44px;
      }
    }
  `;

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#clearStatus();
  }

  willUpdate(changed) {
    if (changed.has('copyValue')) this.#clearStatus();
  }

  #clearStatus() {
    clearTimeout(this.#statusTimer);
    this.#statusTimer = 0;
    this.copyStatus = '';
  }

  async copy() {
    if (isServer || !this.copyValue) return;
    // Clear first and wait a frame, so a repeat copy of the same value is announced again.
    this.#clearStatus();
    await this.updateComplete;
    try {
      await navigator.clipboard.writeText(this.copyValue);
      this.copyStatus = this.copyLabel
        ? i18n.getMessage('Copied {0}', [this.copyLabel])
        : i18n.getMessage('Copied');
    } catch {
      this.copyStatus = i18n.getMessage('Copy failed');
    }
    this.#statusTimer = setTimeout(() => {
      this.#statusTimer = 0;
      this.copyStatus = '';
    }, STATUS_MS);
  }

  render() {
    const chips = (Array.isArray(this.chips) ? this.chips : []).filter((chip) => chip && typeof chip === 'object');
    const stats = (Array.isArray(this.stats) ? this.stats : []).filter((stat) => stat && typeof stat === 'object');
    const short = shorten(this.copyValue);
    // The visible short ID is part of the accessible name (label in name); the
    // copy label says what the ID is. Without a label the name is "Copy" plus the ID.
    const copyName = this.copyLabel
      ? i18n.getMessage('Copy {0}: {1}', [this.copyLabel, short])
      : i18n.getMessage('Copy {0}', [short]);
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card>
      <div class="top">
        <div class="titles">
          <h1 class="title">${this.heading || i18n.getMessage('Untitled record')}</h1>
          ${this.meta ? html`<p class="meta">${this.meta}</p>` : nothing}
        </div>
        ${this.copyValue
          ? html`<div class="copy-row">
              <button
                type="button"
                class="copy aiux-btn aiux-btn-sm"
                aria-label=${copyName}
                title=${this.copyLabel || nothing}
                @click=${() => this.copy()}
              >
                <span aria-hidden="true">${icon({name: 'duplicate', size: 'xs'})}</span>
                <span class="copy-id">${short}</span>
              </button>
              <span class="status" role="status">${this.copyStatus}</span>
            </div>`
          : nothing}
      </div>
      ${chips.length
        ? html`<div class="chips">
            ${chips.map(
              (chip) => html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${chip.tone ?? 'neutral'} label=${chip.label ?? ''} size="sm"></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
            )}
          </div>`
        : nothing}
      ${stats.length
        ? html`<div class="stats">
            <x-2350307-dashboar-dashboard-boilerplate-label-value-list .items=${stats} .columns=${6}></x-2350307-dashboar-dashboard-boilerplate-label-value-list>
          </div>`
        : nothing}
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }
}
