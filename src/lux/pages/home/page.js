import {nothing, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {navigate, getGlobalRouter} from '@servicenow/aiux/aiux-client';
import {redirectFor} from '../../navigation.js';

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

  static async loader(ctx) {
    return {basePath: ctx.basePath ?? ''};
  }

  // A direct load of /home reaches this page before the app router is ready;
  // `navigate` would then fall back to a full load of the path without the app's
  // base path, so the redirect uses the base path itself in that case.
  firstUpdated() {
    const target = redirectFor('/home');
    if (getGlobalRouter()) {
      navigate(target, {replace: true});
    } else {
      window.location.replace(`${this.loaderData?.basePath ?? ''}${target}`);
    }
  }

  render() {
    return nothing;
  }
}
