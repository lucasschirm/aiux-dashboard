import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import {rangeFromParam, rangeToParam} from '../../data/range.js';
import {loadOverview} from '../../data/overview-service.js';
import '../../components/templates/overview-template/overview-template.js';
import {messages} from './messages.js';
import {toOverviewData} from './view-model.js';

const {global} = decorators;

const DEFAULT_RANGE = 'last-28';
const COHORT = 'cohort';

@customElement('x-2350307-dashboar-dashboard-boilerplate-overview-page')
@global(false)
export default class OverviewPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    range: {type: 'string', default: DEFAULT_RANGE, normalize: (value) => rangeToParam(rangeFromParam(value))},
    users: {type: 'enum', values: ['all', 'internal', 'external', 'unknown'], default: 'all'}
  };

  static title() {
    return messages().title;
  }

  // Compare is page state, not URL state: it reaches the service through `state.compare`
  // (default on), so the loader and reloads both see the user's choice.
  static async loadResult(state) {
    return loadOverview({
      range: rangeFromParam(state.range),
      users: state.users,
      compare: state.compare !== false
    });
  }

  // Back and forward adopt the loader's state, which has no compare choice. Keep the user's.
  willUpdate(changed) {
    const compare = this.state?.compare;
    super.willUpdate(changed);
    if (compare !== undefined && this.state.compare === undefined) {
      this.state = {...this.state, compare};
    }
  }

  // The filter bar emits a range, a select value or the compare switch. Range and users
  // are URL state (a filter change pushes history); compare reloads without a navigation.
  onFilterChange = (event) => {
    const detail = event.detail ?? {};
    if ('compare' in detail) {
      this.setCompare(Boolean(detail.compare));
    } else if ('range' in detail) {
      this.setUrlState({range: rangeToParam(detail.range) || DEFAULT_RANGE});
    } else if (detail.id === COHORT) {
      this.setUrlState({users: detail.value});
    }
  };

  onRefresh = () => {
    this.reload();
  };

  async setCompare(compare) {
    this.state = {...this.state, compare};
    await this.reload();
  }

  render() {
    const data = toOverviewData(this.result, this.state, messages(), {
      basePath: this.basePath,
      error: this.loadError
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-overview-template
      .data=${data}
      @dbp-overview:filter-change=${this.onFilterChange}
      @dbp-overview:refresh=${this.onRefresh}
    ></x-2350307-dashboar-dashboard-boilerplate-overview-template>`;
  }
}
