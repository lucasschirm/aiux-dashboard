import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';

// Status dots: success/warning/error/info/primary exist; serious uses the
// warning dot and neutral uses the default grey dot (as status-badge does).
const DOT_CLASS = {
  success: 'aiux-status-success',
  warning: 'aiux-status-warning',
  serious: 'aiux-status-warning',
  error: 'aiux-status-error',
  info: 'aiux-status-info',
  primary: 'aiux-status-primary'
};

/**
 * Coloured status dot. The label is read by screen readers only; the colour
 * never carries meaning on its own when a visible label sits beside it.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-status-dot')
export default class StatusDot extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Tone: success, warning, serious, error, info, neutral or primary')})
  tone = 'neutral';

  @property({type: String, description: i18n.getMessage('Accessible text for the status')})
  label = '';

  static styles = css`
    :host {
      display: inline-flex;
      vertical-align: middle;
    }
    @media (forced-colors: active) {
      .aiux-status {
        background-color: CanvasText;
      }
    }
  `;

  render() {
    const toneClass = DOT_CLASS[this.tone];
    const classes = {'aiux-status': true, 'shrink-0': true, [toneClass ?? 'aiux-status-neutral']: Boolean(toneClass)};
    return html`<span class=${classMap(classes)} aria-hidden="true"></span>${this.label
        ? html`<span class="sr-only">${this.label}</span>`
        : nothing}`;
  }
}
