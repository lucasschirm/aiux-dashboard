import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';

// Variant → DaisyUI button modifier. Default has no modifier.
const VARIANT_CLASS = {
  ghost: 'aiux-btn-ghost',
  'ghost-error': 'aiux-btn-ghost',
  default: '',
  soft: 'aiux-btn-soft',
  primary: 'aiux-btn-primary',
  error: 'aiux-btn-error'
};

// Size → DaisyUI button modifier. Medium is the platform default height.
const SIZE_CLASS = {
  xs: 'aiux-btn-xs',
  sm: 'aiux-btn-sm',
  md: ''
};

/**
 * Icon button for toolbars, row actions and filter controls. Renders a native
 * button (or a link when `href` is set). The label is the accessible name and
 * the tooltip; it is visible text only when `showLabel` is set.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-icon-button')
export default class IconButton extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Platform icon name shown in the button')})
  icon = '';

  @property({type: String, description: i18n.getMessage('Accessible name and tooltip; visible text only when show-label is set')})
  label = '';

  @property({type: String, description: i18n.getMessage('Style: ghost, ghost-error, default, soft, primary or error')})
  variant = 'ghost';

  @property({type: String, description: i18n.getMessage('Size: xs, sm or md')})
  size = 'sm';

  @property({type: Boolean, attribute: 'show-label', description: i18n.getMessage('Render the label as visible text next to the icon')})
  showLabel = false;

  @property({type: String, description: i18n.getMessage('Renders the button as a link to this URL')})
  href = '';

  @property({type: Boolean, description: i18n.getMessage('Disabled: stays focusable, ignores activation')})
  disabled = false;

  @property({type: Boolean, description: i18n.getMessage('Toggle state; sets aria-pressed when not null')})
  pressed = null;

  @property({type: Boolean, description: i18n.getMessage('Disclosure state; sets aria-expanded when not null')})
  expanded = null;

  @property({type: String, description: i18n.getMessage('Popup type for aria-haspopup, such as menu or dialog')})
  haspopup = '';

  static styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
    }
    /* Focus ring: outline-style must be set explicitly inside shadow roots. */
    :focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    /* Pressed: an inverse surface, set here so it wins over the variant classes (soft, primary ...). */
    .target.pressed {
      background: var(--color-base-content);
      border-color: var(--color-base-content);
      color: var(--color-base-100);
    }
    /* Ghost-error: a bare button in the error colour, for destructive row actions. */
    .target.ghost-error:not(.pressed) {
      color: var(--color-error);
    }
    /* Disabled keeps focus, so style it from aria-disabled (the platform rule uses [disabled]). */
    [aria-disabled='true'] {
      opacity: 0.45;
      cursor: not-allowed;
    }
    /* Touch targets: at least 44px below the 40rem tablet breakpoint. */
    @media (max-width: 39.99rem) {
      .target {
        min-height: 44px;
      }
      .target.square {
        min-width: 44px;
      }
    }
    /* Forced colours: a pressed button uses the persistent-selection system colours
       (SelectedItem, never Highlight, which is for hover and keyboard position). An
       unpressed bare button gets a visible ButtonBorder, since its border is transparent. */
    @media (forced-colors: active) {
      :focus-visible {
        outline-color: Highlight;
      }
      .target {
        border: 1px solid ButtonBorder;
      }
      .target.pressed {
        forced-color-adjust: none;
        background: SelectedItem;
        color: SelectedItemText;
        border-color: SelectedItem;
      }
    }
  `;

  handleClick(event) {
    // A disabled control keeps focus but must not activate: stop the event so
    // host-level click listeners do not see it either.
    if (this.disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    emit(this, 'dbp-icon-button:click', {});
  }

  render() {
    const size = Object.hasOwn(SIZE_CLASS, this.size) ? this.size : 'sm';
    const variant = Object.hasOwn(VARIANT_CLASS, this.variant) ? this.variant : 'ghost';
    const modifiers = [VARIANT_CLASS[variant], SIZE_CLASS[size]].filter(Boolean);
    const classes = {
      'aiux-btn': true,
      target: true,
      square: !this.showLabel,
      'aiux-btn-square': !this.showLabel,
      'ghost-error': variant === 'ghost-error',
      'aiux-btn-active': this.pressed === true,
      pressed: this.pressed === true,
      'max-w-full': true,
      ...Object.fromEntries(modifiers.map((c) => [c, true]))
    };
    const content = html`
      ${this.icon ? icon({name: this.icon, size}) : nothing}
      ${this.showLabel ? html`<span class="truncate min-w-0">${this.label}</span>` : nothing}
    `;
    const ariaLabel = this.label || nothing;
    const pressed = this.pressed === null ? nothing : String(this.pressed);
    const expanded = this.expanded === null ? nothing : String(this.expanded);
    const haspopup = this.haspopup || nothing;
    const disabled = this.disabled ? 'true' : nothing;
    const title = this.label || nothing;
    // Only a safe href becomes a link; an unsafe one (javascript:, data: ...) renders the button.
    const link = safeHref(this.href);
    if (link) {
      // Links take no aria-pressed: it is a button-only state.
      return html`<a
        class=${classMap(classes)}
        href=${link}
        aria-label=${ariaLabel}
        title=${title}
        aria-disabled=${disabled}
        aria-expanded=${expanded}
        aria-haspopup=${haspopup}
        @click=${this.handleClick}
        >${content}</a
      >`;
    }
    return html`<button
      type="button"
      class=${classMap(classes)}
      aria-label=${ariaLabel}
      title=${title}
      aria-disabled=${disabled}
      aria-pressed=${pressed}
      aria-expanded=${expanded}
      aria-haspopup=${haspopup}
      @click=${this.handleClick}
    >
      ${content}
    </button>`;
  }
}
