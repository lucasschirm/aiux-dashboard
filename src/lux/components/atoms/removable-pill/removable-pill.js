import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';

/**
 * Applied filter pill with a remove button. A locked pill (a filter the user
 * cannot change) shows a lock icon with a text alternative and no button.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-removable-pill')
export default class RemovablePill extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Visible filter text, such as "State: Open"')})
  label = '';

  @property({type: String, description: i18n.getMessage('Filter key sent with the remove event')})
  value = '';

  @property({type: Boolean, description: i18n.getMessage('Locked filters show a lock icon and no remove button')})
  locked = false;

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
    /* Applied-filter look: a primary tint with a visible subtle border, so the
       shape reads in dark mode too. The tint is mixed here because the platform
       does not define --color-primary-soft. The pill height follows its content. */
    .pill {
      height: auto;
      min-height: 32px;
      background: color-mix(in oklab, var(--color-primary) 22%, var(--color-base-100));
      border: 1px solid var(--color-border-subtle);
      color: var(--color-text-primary);
      padding-block: 0;
      padding-inline-end: 6px;
    }
    /* Touch target: the remove button is 44px at 320; the pill grows to fit it. */
    @media (max-width: 39.99rem) {
      .remove {
        min-width: 44px;
        min-height: 44px;
      }
    }
  `;

  // Focuses the remove button, or the pill itself when it is locked, so a group can move focus without reaching into the shadow root.
  focus(options) {
    (this.renderRoot.querySelector('.remove') ?? this.renderRoot.querySelector('.pill'))?.focus(options);
  }

  handleRemove() {
    emit(this, 'dbp-removable-pill:remove', {value: this.value});
  }

  render() {
    const removeLabel = i18n.getMessage('Remove filter {0}', [this.label]);
    return html`<span class="aiux-pill pill min-w-0 max-w-full" tabindex=${this.locked ? '-1' : nothing}>
      ${this.locked
        ? html`<span class="shrink-0" aria-hidden="true">${icon({name: 'lock', size: 'xs'})}</span>
            <span class="sr-only">${i18n.getMessage('Locked filter')}</span>`
        : nothing}
      <span class="truncate min-w-0" title=${this.label || nothing}>${this.label}</span>
      ${this.locked
        ? nothing
        : html`<button
            type="button"
            class="aiux-btn aiux-btn-ghost aiux-btn-xs aiux-btn-square remove shrink-0"
            aria-label=${removeLabel}
            title=${removeLabel}
            @click=${this.handleRemove}
          >
            ${icon({name: 'close', size: 'xs'})}
          </button>`}
    </span>`;
  }
}
