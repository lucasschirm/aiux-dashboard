import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import '../../components/templates/feed-template/feed-template.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import {loadFeed} from '../../data/feed-service.js';
import {messages} from './messages.js';
import {toFeedData} from './view-model.js';

const {global} = decorators;

// Route /feed. URL state: `user` names the directory user whose feed is previewed ('' is the signed-in user's own feed).
@customElement('x-2350307-dashboar-dashboard-boilerplate-feed-page')
@global(false)
export default class FeedPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    user: {type: 'string', default: ''}
  };

  static title() {
    return messages().title;
  }

  static async loadResult(state) {
    return loadFeed({user: state.user});
  }

  // The template emits this once per preview change. `user` is null for Back to my feed.
  // It is a push navigation (a preview is a new view), and the page sets the new data once the reload lands,
  // which is when the template moves focus to the search box.
  onPreviewChange(event) {
    return this.setUrlState({user: event.detail?.user ?? ''});
  }

  render() {
    const data = toFeedData(this.result, this.state, messages(), {
      loading: this.loading,
      error: this.loadError
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-feed-template
      .data=${data}
      @dbp-feed:preview-change=${(event) => this.onPreviewChange(event)}
      @dbp-feed:retry=${() => this.reload()}
    ></x-2350307-dashboar-dashboard-boilerplate-feed-template>`;
  }
}
