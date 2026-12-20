import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '../select-field/select-field.js';
import {emit} from '../../shared/events.js';

/**
 * Dependent selects: one select-field per level, each level's options come from the
 * selection above it in a nested `tree`. A level stays disabled until its parent is
 * chosen, and changing a level clears every level below it. The tree is nested
 * objects whose leaves are arrays of strings, for example
 * `{learn: {Training: ['Credits']}}` with three levels.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-cascade-select')
export default class CascadeSelect extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Levels as {name, label, placeholder?} objects, top level first')})
  levels = [];

  @property({type: Object, description: i18n.getMessage('Nested options: objects keyed by value, leaves are arrays of values')})
  tree = {};

  @property({type: Array, description: i18n.getMessage('Selected value per level; empty strings mean not chosen')})
  value = [];

  @property({type: String, description: i18n.getMessage('Help text shown under the levels')})
  hint = '';

  @property({type: Boolean, description: i18n.getMessage('Mark every level as required')})
  required = false;

  @property({type: String, description: i18n.getMessage('Error message; wired to the first level that has no value')})
  error = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .root {
      container-type: inline-size;
      contain-intrinsic-inline-size: 20rem;
      min-width: 0;
      max-width: 100%;
    }
    .cs {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    /* Levels sit side by side once the component has room for them. */
    @container (min-width: 40rem) {
      .cs {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: flex-start;
      }
      .cs > * {
        flex: 1 1 200px;
      }
    }
  `;

  // Options for one level: walk the tree along the values chosen above it.
  _optionsAt(index) {
    let node = this.tree ?? {};
    for (let level = 0; level < index; level += 1) {
      const key = this.value[level];
      if (!key || Array.isArray(node) || !Object.hasOwn(node, key)) return [];
      node = node[key];
    }
    if (Array.isArray(node)) return node.map((leaf) => ({value: String(leaf), label: String(leaf)}));
    if (node && typeof node === 'object') return Object.keys(node).map((key) => ({value: key, label: key}));
    return [];
  }

  _onLevelChange(index, selected) {
    // Keep the values above this level, set this one, and clear everything below it.
    const levels = Array.isArray(this.levels) ? this.levels : [];
    const next = Array.from({length: levels.length}, (_, level) => {
      if (level < index) return this.value[level] ?? '';
      return level === index ? selected : '';
    });
    this.value = next;
    emit(this, 'dbp-cascade-select:change', {value: next});
  }

  render() {
    const levels = Array.isArray(this.levels) ? this.levels : [];
    // The error belongs to the first level with no value (or the last level when all are chosen).
    const firstEmpty = levels.findIndex((_, index) => !this.value[index]);
    const errorLevel = firstEmpty >= 0 ? firstEmpty : levels.length - 1;
    return html`<div class="root">
      <div class="cs">
        ${levels.map((level, index) => html`<x-2350307-dashboar-dashboard-boilerplate-select-field
          name=${level.name ?? ''}
          label=${level.label ?? ''}
          value=${this.value[index] ?? ''}
          placeholder=${level.placeholder || i18n.getMessage('Choose…')}
          .options=${this._optionsAt(index)}
          ?disabled=${index > 0 && !this.value[index - 1]}
          ?required=${this.required}
          error=${this.error && index === errorLevel ? this.error : nothing}
          hint=${index === levels.length - 1 && this.hint ? this.hint : nothing}
          @dbp-select-field:change=${(event) => {
            event.stopPropagation();
            this._onLevelChange(index, event.detail.value);
          }}
        ></x-2350307-dashboar-dashboard-boilerplate-select-field>`)}
      </div>
    </div>`;
  }
}
