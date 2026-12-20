// Analytics route (/analytics). Reads its state from the URL, loads the three
// sections through the mock service and hands them to the analytics template.
// Renders the template and nothing else.
import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import '../../components/templates/analytics-template/analytics-template.js';
import {loadAnalytics} from '../../data/analytics-service.js';
import {DEFAULT_RANGE_TOKEN, rangeFromParam, rangeToParam} from '../../data/range.js';
import {toAnalyticsData, TABS, USERS, USERS_SELECT_ID} from './view-model.js';
import {messages} from './messages.js';

const {global} = decorators;

@customElement('x-2350307-dashboar-dashboard-boilerplate-analytics-page')
@global(false)
export default class AnalyticsPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    tab: {type: 'enum', values: [...TABS], default: 'overview'},
    range: {type: 'string', default: DEFAULT_RANGE_TOKEN, normalize: (value) => rangeToParam(rangeFromParam(value))},
    users: {type: 'enum', values: [...USERS], default: 'all'}
  };

  // `loadAnalytics` returns every tab's section, so `tab` changes only which one shows: it writes the URL without a reload.
  static dataKeys = ['range', 'users'];

  static title() {
    return i18n.getMessage('Analytics');
  }

  static async loadResult(state) {
    return loadAnalytics({tab: state.tab, range: rangeFromParam(state.range), users: state.users});
  }

  onTabChange(event) {
    const tab = event.detail?.tab;
    if (!TABS.includes(tab)) return undefined;
    return this.setUrlState({tab}, {replace: true});
  }

  onTopicChange() {
    // The selected case topic is presentation state of the template: it is not
    // in the URL, so the page has nothing to load or record.
  }

  onFilterChange(event) {
    const detail = event.detail ?? {};
    if ('range' in detail) {
      const range = rangeToParam(detail.range);
      return range ? this.setUrlState({range}) : undefined;
    }
    if (detail.id === USERS_SELECT_ID && USERS.includes(detail.value)) {
      return this.setUrlState({users: detail.value});
    }
    return undefined;
  }

  onEmptyAction() {
    return this.setUrlState({range: DEFAULT_RANGE_TOKEN, users: 'all'});
  }

  render() {
    const data = toAnalyticsData(this.result, this.state, messages(), {
      basePath: this.basePath,
      error: this.loadError
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-analytics-template
      .data=${data}
      @dbp-analytics:tab-change=${(event) => this.onTabChange(event)}
      @dbp-analytics:topic-change=${() => this.onTopicChange()}
      @dbp-analytics:filter-change=${(event) => this.onFilterChange(event)}
      @dbp-analytics:refresh=${() => this.reload()}
      @dbp-analytics:empty-action=${() => this.onEmptyAction()}
    ></x-2350307-dashboar-dashboard-boilerplate-analytics-template>`;
  }
}
