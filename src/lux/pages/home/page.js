import {nothing, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {navigate} from '@servicenow/aiux/aiux-client';

const {global} = decorators;

// Legacy entry point: keeps old /home links working by sending them to the
// overview page. Renders nothing.
@customElement('x-2350307-dashboar-dashboard-boilerplate-home-page')
@global(false)
export default class HomePage extends AIUXElement {
  static styles = css`
    :host {
      display: contents;
    }
  `;

  firstUpdated() {
    navigate('/overview', {replace: true});
  }

  render() {
    return nothing;
  }
}
