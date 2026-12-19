import {html, css, nothing} from 'lit';
import {customElement, property, query} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-sn-popover';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {emit} from '../../shared/events.js';

/**
 * Saved filter views in a menu. The trigger shows the current view, or "Custom
 * (unsaved)" when the filters were edited. Each view is a menu radio item with a
 * check mark; "Save current filters as view" is a menu item below a divider. The
 * menu uses the popover's list keyboard model (arrows, Home, End; Escape returns focus).
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-saved-views-menu')
export default class SavedViewsMenu extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Saved views as {id, name, scope} objects')})
  views = [];

  @property({type: String, description: i18n.getMessage('Id of the current view; empty means Custom (unsaved)')})
  value = '';

  @property({type: String, description: i18n.getMessage('Visible prefix of the trigger; empty means "View"')})
  label = '';

  @property({type: String, attribute: 'save-label', description: i18n.getMessage('Text of the save menu item; empty uses the default')})
  saveLabel = '';

  @property({type: Boolean, description: i18n.getMessage('Shows the menu open; kept in sync when the user opens or closes it')})
  open = false;

  @query('aiux-sn-popover')
  _popover;

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    aiux-sn-popover {
      display: inline-block;
      max-width: 100%;
    }
    .trigger {
      max-width: 100%;
    }
    .trigger:focus-visible {
      outline-style: solid;
      outline-width: 2px;
      outline-offset: 2px;
      outline-color: var(--color-primary);
    }
    @media (max-width: 39.99rem) {
      .trigger {
        min-height: 44px;
      }
    }
    @media (forced-colors: active) {
      .trigger {
        border: 1px solid ButtonBorder;
      }
    }
  `;

  updated(changed) {
    super.updated(changed);
    if (changed.has('open') && this._popover && this._popover.opened !== this.open) {
      this._popover.opened = this.open;
    }
  }

  _views() {
    return Array.isArray(this.views) ? this.views : [];
  }

  _currentName() {
    const current = this._views().find((view) => view.id === this.value);
    return current ? current.name : i18n.getMessage('Custom (unsaved)');
  }

  _select(id) {
    this._popover?.hide();
    if (id === this.value) return;
    emit(this, 'dbp-saved-views-menu:select', {id});
  }

  _save() {
    this._popover?.hide();
    emit(this, 'dbp-saved-views-menu:save', {});
  }

  _onOpened() {
    this.open = true;
  }

  _onClosed() {
    this.open = false;
  }

  /* eslint-disable @servicenow/aiux-a11y/menuitem-requires-menu-parent -- items render inside the role="menu" element via .map(); the menu role is set on the popover panel (configAria), which holds these items once it opens */
  render() {
    const label = this.label || i18n.getMessage('View');
    const menuLabel = i18n.getMessage('Saved views');
    const triggerText = i18n.getMessage('{0}: {1}', [label, this._currentName()]);
    return html`
      <aiux-sn-popover
        placement="bottom-start"
        interaction-type="listbox"
        .constrain=${{maxWidth: 320}}
        .configAria=${{panel: {role: 'menu', 'aria-label': menuLabel}}}
        @aiux-sn-popover:opened=${this._onOpened}
        @aiux-sn-popover:closed=${this._onClosed}
      >
        <button slot="trigger" type="button" class="trigger aiux-btn aiux-btn-sm min-w-0 max-w-full">
          ${icon({name: 'bookmark', size: 'sm'})}
          <span class="min-w-0 truncate" title=${triggerText}>${triggerText}</span>
          ${icon({name: 'chevron-down', size: 'xs'})}
        </button>
        <div slot="content" class="svm-content">
          <style>
            .svm-content {
              display: flex;
              flex-direction: column;
              min-width: 14rem;
              max-width: 320px;
            }
            .svm-item {
              display: flex;
              align-items: center;
              gap: 8px;
              width: 100%;
              min-height: 32px;
              margin: 0;
              padding: 6px 10px;
              border: 1px solid transparent;
              box-shadow: none;
              font: inherit;
              border-radius: 6px;
              text-align: start;
              background: transparent;
              color: var(--color-text-primary);
              font-size: 13px;
              cursor: pointer;
            }
            .svm-item:hover {
              background: var(--color-base-200);
            }
            .svm-item:focus-visible {
              outline: 2px solid var(--color-primary);
              outline-offset: -2px;
            }
            .svm-name {
              flex: 1 1 auto;
              min-width: 0;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
            .svm-scope {
              flex: none;
              font-size: 12px;
              color: var(--color-text-secondary);
            }
            .svm-check {
              flex: none;
              width: 16px;
              color: var(--color-primary);
            }
            .svm-divider {
              margin: 4px 0;
              border: 0;
              border-top: 1px solid var(--color-border-subtle);
            }
            @media (max-width: 39.99rem) {
              .svm-item {
                min-height: 44px;
              }
            }
            @media (forced-colors: active) {
              .svm-item[aria-checked='true'] {
                forced-color-adjust: none;
                background: SelectedItem;
                color: SelectedItemText;
              }
              .svm-item:focus-visible {
                outline-color: Highlight;
              }
            }
          </style>
          ${this._views().map((view) => {
            const checked = view.id === this.value;
            return html`<button
              type="button"
              role="menuitemradio"
              class="svm-item"
              aria-checked=${checked ? 'true' : 'false'}
              @click=${() => this._select(view.id)}
            >
              <span class="svm-check" aria-hidden="true">${checked ? icon({name: 'check', size: 'xs'}) : nothing}</span>
              <span class="svm-name" title=${view.name}>${view.name}</span>
              ${view.scope ? html`<span class="svm-scope">${view.scope}</span>` : nothing}
            </button>`;
          })}
          ${this._views().length > 0 ? html`<hr class="svm-divider" />` : nothing}
          <button type="button" role="menuitem" class="svm-item" @click=${this._save}>
            <span class="svm-check" aria-hidden="true">${icon({name: 'plus', size: 'xs'})}</span>
            <span class="svm-name">${this.saveLabel || i18n.getMessage('Save current filters as view…')}</span>
          </button>
        </div>
      </aiux-sn-popover>
    `;
  }
  /* eslint-enable @servicenow/aiux-a11y/menuitem-requires-menu-parent */
}
