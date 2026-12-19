import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';

// Tone → DaisyUI badge class. The platform has no "serious" badge; the
// orange severity badge carries it. Neutral uses the soft style.
const TONE_CLASS = {
  success: 'aiux-badge-success',
  warning: 'aiux-badge-warning',
  serious: 'aiux-badge-high',
  error: 'aiux-badge-error',
  info: 'aiux-badge-info',
  primary: 'aiux-badge-primary',
  neutral: 'aiux-badge-neutral aiux-badge-soft'
};

// Status dots: success/warning/error/info exist; others use the default dot.
const DOT_CLASS = {
  success: 'aiux-status-success',
  warning: 'aiux-status-warning',
  serious: 'aiux-status-warning',
  error: 'aiux-status-error',
  info: 'aiux-status-info',
  primary: 'aiux-status-primary'
};

/**
 * Status, category or count label. The label is always visible text, so
 * the tone colour never carries meaning on its own.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-status-badge')
export default class StatusBadge extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Tone: success, warning, serious, error, info, neutral or primary')})
  tone = 'neutral';

  @property({type: String, description: i18n.getMessage('Visible badge text')})
  label = '';

  @property({type: String, description: i18n.getMessage('Size: xs, sm, md or lg')})
  size = 'sm';

  @property({type: Boolean, description: i18n.getMessage('Show a status dot before the label')})
  dot = false;

  @property({type: String, description: i18n.getMessage('Decorative icon name shown before the label')})
  icon = '';

  @property({type: String, description: i18n.getMessage('Renders the badge as a link to this URL')})
  href = '';

  @property({type: String, attribute: 'tooltip', description: i18n.getMessage('Extra detail shown on hover')})
  tooltip = '';

  static styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
    }
  `;

  render() {
    const classes = {
      'aiux-badge': true,
      [`aiux-badge-${this.size}`]: ['xs', 'sm', 'md', 'lg'].includes(this.size),
      'max-w-full': true,
      'gap-1': true,
      'no-underline': true,
      'hover:underline': Boolean(this.href),
      ...Object.fromEntries((TONE_CLASS[this.tone] ?? TONE_CLASS.neutral).split(' ').map((c) => [c, true]))
    };
    const content = html`
      ${this.dot
        ? html`<span class="aiux-status ${DOT_CLASS[this.tone] ?? ''}" aria-hidden="true"></span>`
        : nothing}
      ${this.icon ? icon({name: this.icon, size: 'xs'}) : nothing}
      <span class="truncate">${this.label}</span>
    `;
    const title = this.tooltip || nothing;
    return this.href
      ? html`<a class=${classMap(classes)} href=${this.href} title=${title}>${content}</a>`
      : html`<span class=${classMap(classes)} title=${title}>${content}</span>`;
  }
}
