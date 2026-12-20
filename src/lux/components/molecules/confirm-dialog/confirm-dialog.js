import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-dialog';
import {emit} from '../../shared/events.js';

/**
 * Confirmation dialog for destructive or important actions, built on the
 * packaged modal dialog (role dialog; the alertdialog role waits for the runtime
 * floor to serve aiux-dialog's dialog-role). Cancel has initial focus. Confirm, Cancel, Escape and a
 * backdrop click emit once; the host sets `open` to false in response.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-confirm-dialog')
export default class ConfirmDialog extends AIUXElement {
  @property({type: Boolean, description: i18n.getMessage('Shows the confirmation dialog')})
  open = false;

  @property({type: String, description: i18n.getMessage('Dialog heading, the accessible name')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Explanation of what the action does')})
  message = '';

  @property({type: String, attribute: 'confirm-label', description: i18n.getMessage('Confirm button text; empty means Delete')})
  confirmLabel = '';

  @property({type: String, attribute: 'cancel-label', description: i18n.getMessage('Cancel button text; empty means Cancel')})
  cancelLabel = '';

  @property({type: String, description: i18n.getMessage('Confirm button tone: danger or primary')})
  tone = 'danger';

  static styles = css`
    :host {
      display: block;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    button:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Touch targets: 44px tall below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      button {
        min-height: 44px;
      }
    }
    .message {
      margin: 0;
      color: var(--color-text-secondary);
      font-size: 0.875rem;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    h2 {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 600;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      width: 100%;
    }
  `;

  // Escape and a backdrop click ask to close: cancel the request and let the host
  // set `open`, so the dialog stays in sync with the host state.
  _onCloseRequest(event) {
    event.preventDefault();
    emit(this, 'dbp-confirm-dialog:cancel', {});
  }

  render() {
    const confirmLabel = this.confirmLabel || i18n.getMessage('Delete');
    const cancelLabel = this.cancelLabel || i18n.getMessage('Cancel');
    const confirmClass = this.tone === 'primary' ? 'aiux-btn-primary' : 'aiux-btn-error';
    // dialog-role (alertdialog) needs a newer platform than the runtime floor; restore it when the floor serves tag:aiux-dialog/attr:dialog-role.
    return html`
      <!-- The message is visible body text only. dialog-description is not used: it
           would make the packaged dialog focus the box on open, moving initial focus
           off Cancel (the spec requires Cancel first), so aria-describedby is not set. -->
      <aiux-dialog
        size="sm"
        dialog-label=${this.heading}
        ?open=${this.open}
        .showCloseButton=${false}
        @aiux-dialog-close-request=${this._onCloseRequest}
      >
        <h2 slot="header">${this.heading}</h2>
        <p class="message">${this.message}</p>
        <div slot="footer" class="actions">
          <button
            type="button"
            class="aiux-btn"
            @click=${() => emit(this, 'dbp-confirm-dialog:cancel', {})}
          >${cancelLabel}</button>
          <button
            type="button"
            class="aiux-btn ${confirmClass}"
            @click=${() => emit(this, 'dbp-confirm-dialog:confirm', {})}
          >${confirmLabel}</button>
        </div>
      </aiux-dialog>
    `;
  }
}
