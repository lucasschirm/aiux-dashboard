import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';

// Kind → tone, from the RecordDetail trace board (K map): PLAN primary,
// RUN success, TOOL warning, LLM info, STEP and GROUP neutral. The platform
// badge classes carry each tone's paired text colour for both themes.
const KINDS = ['PLAN', 'RUN', 'STEP', 'TOOL', 'LLM', 'GROUP'];
const KIND_CLASS = {
  PLAN: 'aiux-badge-primary',
  RUN: 'aiux-badge-success',
  STEP: 'aiux-badge-neutral aiux-badge-soft',
  TOOL: 'aiux-badge-warning',
  LLM: 'aiux-badge-info',
  GROUP: 'aiux-badge-neutral aiux-badge-soft'
};

/**
 * Small uppercase tag naming a trace node kind. The text is always visible.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-kind-chip')
export default class KindChip extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Node kind: PLAN, RUN, STEP, TOOL, LLM or GROUP')})
  kind = 'STEP';

  @property({type: String, description: i18n.getMessage('Visible chip text; defaults to the kind')})
  label = '';

  static styles = css`
    :host {
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
    }
    .kind-chip {
      display: inline-block;
      max-width: 100%;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `;

  render() {
    const known = KINDS.includes(this.kind) ? this.kind : 'STEP';
    const text = this.label || this.kind;
    const classes = {'aiux-badge': true, 'aiux-badge-xs': true, 'kind-chip': true, [`kind-${known}`]: true};
    for (const cls of KIND_CLASS[known].split(' ')) classes[cls] = true;
    return html`<span class=${classMap(classes)} title=${text}>${text}</span>`;
  }
}
