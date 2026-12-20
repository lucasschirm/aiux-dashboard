import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import '../../components/templates/logs-template/logs-template.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import {queryLogs} from '../../data/logs-service.js';
import {LOG_LEVELS} from '../../data/logs-mock.js';
import {messages} from './messages.js';
import {normalizeSort, PAGE_SIZE, parseSort, toLogsData} from './view-model.js';

const {global} = decorators;

/**
 * The Logs route. The URL holds the level, the search text, the sort and the
 * page; the template owns only transient UI state. Every template event either
 * writes the URL and reloads, or reloads in place (refresh).
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-logs-page')
@global(false)
export default class LogsPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    level: {type: 'enum', values: [...LOG_LEVELS], default: null},
    q: {type: 'string', default: ''},
    sort: {type: 'string', default: 'created:desc', normalize: normalizeSort},
    page: {type: 'int', default: 1, min: 1}
  };

  static title() {
    return messages().title;
  }

  static async loadResult(state) {
    return queryLogs({
      level: state.level,
      q: state.q,
      sort: parseSort(state.sort),
      page: state.page,
      pageSize: PAGE_SIZE
    });
  }

  render() {
    const data = toLogsData(this.result, this.state, messages(), {
      loading: this.loading,
      error: this.loadError
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-logs-template
      .data=${data}
      @dbp-logs:level-change=${(event) => this.setUrlState({level: event.detail.level})}
      @dbp-logs:search=${(event) => this.setUrlState({q: event.detail.query}, {replace: true})}
      @dbp-logs:sort-change=${(event) =>
        this.setUrlState({sort: `${event.detail.key}:${event.detail.dir}`})}
      @dbp-logs:page-change=${(event) => this.setUrlState({page: event.detail.page})}
      @dbp-logs:refresh=${() => this.reload()}
    ></x-2350307-dashboar-dashboard-boilerplate-logs-template>`;
  }
}
