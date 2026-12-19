import {html, css, isServer, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {
  AIUXWidgetElement,
  decorators
} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
const {
  name,
  description,
  bestFor,
  chatCompatible,
  category,
  server,
  discoverable
} = decorators;

const LEVELS = ['ok', 'warning', 'critical'];

// One formatter per locale, reused across renders. The locale comes from the
// page language (the ServiceNow user's language), not the browser default.
const numberFormats = new Map();

// Normalise a POSIX tag (en_US) to BCP 47 (en-US). An invalid tag falls back
// to the browser default instead of throwing inside render.
function resolveLocale() {
  if (isServer) return undefined;
  const raw = (document.documentElement.lang || navigator.language || '').replace(/_/g, '-');
  try {
    const [canonical] = Intl.getCanonicalLocales(raw);
    return canonical || undefined;
  } catch {
    return undefined;
  }
}

function formatCount(count) {
  const locale = resolveLocale();
  let format = numberFormats.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale);
    numberFormats.set(locale, format);
  }
  return format.format(count);
}

@customElement('x-2350307-dashboar-dashboard-boilerplate-status-card')
@name('Status Card')
@description('Shows a record count with a status level.')
@bestFor('Showing a single KPI with ok/warning/critical status.')
@chatCompatible(false)
@category('custom')
@server('./server-script.js')
@discoverable(true)
export default class StatusCardWidget extends AIUXWidgetElement {
  static fetchDataOnConnect = false;

  static properties = {
    heading: {type: String},
    table: {type: String},
    filter: {type: String},
    _status: {type: String, state: true},
    _count: {type: Number, state: true},
    _level: {type: String, state: true},
    _busy: {type: Boolean, state: true}
  };

  static styles = css`
    :host {
      display: block;
    }
  `;

  constructor() {
    super();
    this.heading = '';
    this.table = 'incident';
    this.filter = 'active';
    this._status = 'loading';
    this._count = 0;
    this._level = 'ok';
    this._busy = false;
    this._fetching = false; // in-flight guard, not reactive
  }

  connectedCallback() {
    super.connectedCallback();
    if (!isServer) {
      this.load();
    }
  }

  async load() {
    if (this._fetching) return;
    this._fetching = true;
    // The state change can remove the focused control (Refresh or Retry), so
    // remember whether focus was inside the card and restore it after settling.
    const hadFocus = this.renderRoot.activeElement !== null;
    // The first load and a retry show the loading paragraph. A reload from
    // the ready state keeps the count and the Refresh button in the DOM, so
    // keyboard focus is not lost.
    if (this._status === 'ready') {
      this._busy = true;
    } else {
      this._status = 'loading';
    }
    try {
      const res = await this.server.get({});
      if (res && typeof res.count === 'number' && LEVELS.includes(res.level)) {
        this._count = res.count;
        this._level = res.level;
        this._status = 'ready';
      } else if (res?.error === 'forbidden') {
        this._status = 'forbidden';
      } else {
        this._status = 'error';
      }
    } catch {
      this._status = 'error';
    } finally {
      this._busy = false;
      this._fetching = false;
    }
    if (hadFocus) {
      await this.updateComplete;
      // Restore focus only when the state change removed the focused control
      // and focus fell to the page. If the user moved focus elsewhere while
      // the request was in flight, leave it where they put it.
      const lost =
        this.renderRoot.activeElement === null &&
        (document.activeElement === document.body || document.activeElement === null);
      if (lost) {
        this._restoreFocus();
      }
    }
  }

  _restoreFocus() {
    const target = {
      ready: '[data-refresh]',
      error: '[data-retry]',
      forbidden: '[data-alert]'
    }[this._status];
    this.renderRoot.querySelector(target)?.focus();
  }

  async _handleRefresh() {
    if (this._fetching) return;
    await this.load();
    if (this._status === 'ready') {
      this.dispatchEvent(
        new CustomEvent('status-card-refresh', {
          bubbles: true,
          composed: true,
          detail: {count: this._count, level: this._level}
        })
      );
    }
  }

  _renderLevelBadge() {
    switch (this._level) {
      case 'warning':
        return html`<span class="aiux-badge aiux-badge-soft aiux-badge-warning">${i18n.getMessage('Warning')}</span>`;
      case 'critical':
        return html`<span class="aiux-badge aiux-badge-soft aiux-badge-error">${i18n.getMessage('Critical')}</span>`;
      default:
        return html`<span class="aiux-badge aiux-badge-soft aiux-badge-success">${i18n.getMessage('OK')}</span>`;
    }
  }

  _renderBody() {
    switch (this._status) {
      case 'ready':
        return html`
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div class="text-4xl font-bold">${formatCount(this._count)}</div>
            ${this._renderLevelBadge()}
          </div>
          <button
            class="aiux-btn aiux-btn-sm mt-4"
            data-refresh
            aria-disabled=${this._busy ? 'true' : nothing}
            @click=${this._handleRefresh}>${i18n.getMessage('Refresh')}</button>
        `;
      case 'forbidden':
        return html`<p role="alert" tabindex="-1" data-alert class="mt-2 text-sm">${i18n.getMessage('You do not have access to this data.')}</p>`;
      case 'error':
        return html`
          <p role="alert" class="mt-2 text-sm">${i18n.getMessage('Could not load status.')}</p>
          <button class="aiux-btn aiux-btn-sm mt-4" data-retry @click=${() => this.load()}>${i18n.getMessage('Retry')}</button>
        `;
      default:
        return html`<p role="status" class="mt-2 text-sm">${i18n.getMessage('Loading status…')}</p>`;
    }
  }

  render() {
    const heading = this.heading || i18n.getMessage('Status');
    return html`
      <section
        class="aiux-card aiux-card-border bg-base-100 min-w-[16rem] p-4"
        aria-busy=${this._busy ? 'true' : nothing}>
        <h3 class="break-words text-lg font-semibold">${heading}</h3>
        ${this._renderBody()}
      </section>
    `;
  }
}
