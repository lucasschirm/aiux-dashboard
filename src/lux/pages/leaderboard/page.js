// Leaderboard route (/leaderboard). Reads its state from the URL, loads the widget
// result through the mock service and hands it to the leaderboard template.
// Renders the template and nothing else.
import {html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import {toUrlQuery} from '../shared/url-state.js';
import '../../components/templates/leaderboard-template/leaderboard-template.js';
import {loadLeaderboard} from '../../data/widgets-service.js';
import {rangeFromParam, rangeToParam} from '../../data/range.js';
import {messages} from './messages.js';
import {
  AUDIENCE_VALUES,
  DEFAULT_JTBD,
  DEFAULT_SOURCES,
  FILTER_DEFAULTS,
  JTBD_SELECT_ID,
  JTBD_VALUES,
  QUICK_FILTERS,
  SOURCE_NAMES,
  SOURCES_SELECT_ID,
  TEST_SELECT_ID,
  toLeaderboardData,
  TYPES
} from './view-model.js';

const {global} = decorators;

const SOURCE_MODES = ['sample', 'live'];
/** The URL keys that clear-filters resets to their schema defaults (source mode and the open widget are handled apart). */
const FILTER_KEYS = ['range', 'type', 'audience', 'sources', 'jtbd', 'test', 'quick'];

/** Keeps the values a multi-select reports that the schema knows, in the order it reports them. */
const known = (values, allowed) => (Array.isArray(values) ? values.filter((value) => allowed.includes(value)) : []);

@customElement('x-2350307-dashboar-dashboard-boilerplate-leaderboard-page')
@global(false)
export default class LeaderboardPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    range: {type: 'string', default: FILTER_DEFAULTS.range, normalize: (value) => rangeToParam(rangeFromParam(value))},
    source: {type: 'enum', values: SOURCE_MODES, default: 'sample'},
    quick: {type: 'enum', values: [...QUICK_FILTERS], default: FILTER_DEFAULTS.quick},
    widget: {type: 'string', default: ''},
    type: {type: 'enum', values: [...TYPES], default: FILTER_DEFAULTS.type},
    audience: {type: 'enum', values: [...AUDIENCE_VALUES], default: FILTER_DEFAULTS.audience},
    sources: {type: 'list', values: [...SOURCE_NAMES], default: [...DEFAULT_SOURCES]},
    jtbd: {type: 'list', values: [...JTBD_VALUES], default: [...DEFAULT_JTBD]},
    test: {type: 'bool', default: FILTER_DEFAULTS.test}
  };

  // Only these keys change what loadLeaderboard returns (range, source and the filters it reads). Quick filter and
  // the open widget narrow or open the loaded rows, so changing them writes the URL without a reload.
  static dataKeys = ['range', 'source', 'type', 'audience', 'sources', 'jtbd', 'test'];

  // A widget that is not among the loaded rows is not written back: the next push drops it.
  // With no result yet nothing is proven invalid, so the state is kept.
  static canonicalState(state, result) {
    if (!result || !state.widget) return state;
    return Object.prototype.hasOwnProperty.call(result.details, state.widget) ? state : {...state, widget: ''};
  }

  static title() {
    return messages().title;
  }

  static async loadResult(state) {
    return loadLeaderboard({
      range: rangeFromParam(state.range),
      source: state.source,
      filters: {
        type: state.type,
        audience: state.audience,
        sources: state.sources,
        jtbd: state.jtbd,
        test: state.test
      }
    });
  }

  // The multi-select key of the current run of picks. The run's first URL change adds a history entry
  // and later ones replace it, so Back undoes the run as a whole.
  _run = null;

  willUpdate(changed) {
    const adopted = this._adoptedLoaderData;
    super.willUpdate(changed);
    // New loader data (first load, Back, Forward) ends the run.
    if (this._adoptedLoaderData !== adopted) this._run = null;
  }

  // Every write that changes the URL ends the run, or starts the one named by `run`. A write that
  // leaves the URL as it was changes nothing.
  setUrlState(patch, {replace = false, run = null} = {}) {
    const query = () => JSON.stringify(toUrlQuery(this.state, this.constructor.urlSchema));
    const before = query();
    const done = super.setUrlState(patch, {replace: replace || (run !== null && run === this._run)});
    // The state is written before the first await, so the URL it stands for is already current.
    if (query() !== before) this._run = run;
    return done;
  }

  // Source is URL state: it changes which data loads, and a choice pushes history.
  onSourceChange = (event) => {
    const value = event.detail?.value;
    if (SOURCE_MODES.includes(value)) return this.setUrlState({source: value});
    return undefined;
  };

  // The filter bar's range, the selects, the two multi-selects and test traffic change which data
  // loads, so they are URL state (a choice pushes history; a run of multi-select picks pushes once).
  onFilterChange = (event) => {
    const detail = event.detail ?? {};
    switch (detail.id) {
      case 'range': {
        const range = rangeToParam(detail.value);
        return range ? this.setUrlState({range}) : undefined;
      }
      case 'type':
        return TYPES.includes(detail.value) ? this.setUrlState({type: detail.value}) : undefined;
      case 'audience':
        return AUDIENCE_VALUES.includes(detail.value) ? this.setUrlState({audience: detail.value}) : undefined;
      case SOURCES_SELECT_ID:
        return this.setUrlState({sources: known(detail.value, SOURCE_NAMES)}, {run: 'sources'});
      case JTBD_SELECT_ID:
        return this.setUrlState({jtbd: known(detail.value, JTBD_VALUES)}, {run: 'jtbd'});
      case TEST_SELECT_ID:
        return this.setUrlState({test: detail.value === true});
      default:
        return undefined;
    }
  };

  // The quick filter narrows the table in the template, but the URL keeps it so a link opens the same
  // view. It is a choice of the view, so it replaces the history entry.
  onQuickFilterChange = (event) => {
    const value = event.detail?.value;
    if (QUICK_FILTERS.includes(value)) return this.setUrlState({quick: value}, {replace: true});
    return undefined;
  };

  // The drawer's row is URL state: opening a row or closing the drawer records it with replace.
  onDetailChange = (event) => {
    const id = event.detail?.id;
    return this.setUrlState({widget: typeof id === 'string' ? id : ''}, {replace: true});
  };

  // Clear filters (the empty table's action): every filter key returns to its schema default and the drawer
  // closes. The source mode stays. It is a filter change, so it pushes history like the other filter changes.
  onClearFilters = () => {
    const schema = this.constructor.urlSchema;
    const patch = {widget: ''};
    for (const key of FILTER_KEYS) {
      const value = schema[key].default;
      patch[key] = Array.isArray(value) ? [...value] : value;
    }
    return this.setUrlState(patch);
  };

  render() {
    const data = toLeaderboardData(this.result, this.state, messages(), {
      basePath: this.basePath,
      error: this.loadError
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-leaderboard-template
      .data=${data}
      @dbp-leaderboard:source-change=${this.onSourceChange}
      @dbp-leaderboard:filter-change=${this.onFilterChange}
      @dbp-leaderboard:quick-filter-change=${this.onQuickFilterChange}
      @dbp-leaderboard:detail-change=${this.onDetailChange}
      @dbp-leaderboard:clear-filters=${this.onClearFilters}
    ></x-2350307-dashboar-dashboard-boilerplate-leaderboard-template>`;
  }
}
