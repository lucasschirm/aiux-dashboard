import {html, isServer} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import '../../components/templates/records-template/records-template.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from '../shared/dashboard-page.js';
import {readUrlState} from '../shared/url-state.js';
import {createLatest} from '../shared/latest.js';
import {
  countConversations,
  listViews,
  queryConversations,
  saveView
} from '../../data/conversations-service.js';
import {AGENT_KEYS, CONVERSATION_STATES, TIMEFRAMES} from '../../data/conversations-mock.js';
import {messages} from './messages.js';
import {
  DEFAULT_DENSITY,
  DENSITIES,
  PAGE_SIZES,
  effectiveFilters,
  fromFilters,
  toFilters,
  toRecordsData
} from './view-model.js';

const {global} = decorators;

// Per-viewer density preference (a convenience, not URL state).
const DENSITY_KEY = 'dbp.records.density';

/**
 * The Records route. The URL holds the filters, the saved view and the page;
 * density is a per-viewer preference in localStorage. Filter changes push a
 * history entry, typing in the search box replaces it, and any filter change
 * resets the page to 1.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-records-page')
@global(false)
export default class RecordsPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    q: {type: 'string', default: ''},
    user: {type: 'string', default: ''},
    agent: {type: 'enum', values: [...AGENT_KEYS], default: ''},
    state: {type: 'enum', values: [...CONVERSATION_STATES], default: ''},
    days: {type: 'enum', values: [...TIMEFRAMES], default: ''},
    view: {type: 'string', default: ''},
    page: {type: 'int', default: 1, min: 1},
    size: {type: 'enum', values: [...PAGE_SIZES], default: '25'}
  };

  @state() density = DEFAULT_DENSITY;

  // The count for the filter sheet's Show results button, from the latest draft.
  @state() resultCount = null;

  _draftLatest = createLatest();

  static title() {
    return messages().title;
  }

  // A view the loaded list does not have reads as no view (and is dropped from the URL on the next push).
  // Before the list loads there is nothing to check against, so the state is kept.
  static canonicalState(state, result) {
    const views = result?.views;
    if (!views || !state.view || views.some((view) => view.id === state.view)) return state;
    return {...state, view: ''};
  }

  static async loadResult(state) {
    const views = await listViews();
    const filters = effectiveFilters(state, views);
    const page = await queryConversations({filters, page: state.page, pageSize: Number(state.size)});
    return {...page, views, filters};
  }

  connectedCallback() {
    super.connectedCallback();
    if (isServer) return;
    try {
      const stored = window.localStorage.getItem(DENSITY_KEY);
      if (DENSITIES.includes(stored)) this.density = stored;
    } catch {
      // Storage is blocked or unavailable: the default density stays.
    }
  }

  // A new URL state makes any count of the earlier filters stale.
  setUrlState(patch, options) {
    this.resultCount = null;
    this._draftLatest.invalidate();
    return super.setUrlState(patch, options);
  }

  // Apply: the values become the URL filters, and the saved view is cleared (the filters are no longer a view).
  // Values are cleaned against the schema, so an option the URL would reject is never written.
  // The search box ('search') replaces the history entry, so each typing burst is one entry; Apply, Enter, chips
  // and the clear action ('apply') push one.
  _apply(values, source) {
    const clean = readUrlState({...fromFilters(values), view: ''}, RecordsPage.urlSchema);
    return this.setUrlState(
      {
        q: clean.q,
        user: clean.user,
        agent: clean.agent,
        state: clean.state,
        days: clean.days,
        view: ''
      },
      {replace: source === 'search'}
    );
  }

  // Choosing a saved view writes its values and its id to the URL, so a deep link reproduces it.
  _selectView(id) {
    const view = this.result?.views?.find((item) => item.id === id);
    if (!view) return this.setUrlState({view: id});
    const values = view.values ?? {};
    return this.setUrlState({
      q: values.id ?? '',
      user: values.user ?? '',
      agent: values.agent ?? '',
      state: values.state ?? '',
      days: values.timeframe ?? '',
      view: id
    });
  }

  // Saves the filters in force as a view, then makes it the current view.
  async _saveView() {
    const views = this.result?.views ?? [];
    const values = this.result?.filters ?? toFilters(this.state);
    let saved;
    try {
      saved = await saveView(messages().viewName(views.length + 1), values);
    } catch {
      // Nothing was saved: the URL and the view stay as they are. The template has no error state for the menu.
      return;
    }
    // The page knows the new view before the reload that lists it, so a push made during that reload keeps it.
    if (this.result) this.result = {...this.result, views: [...views, saved]};
    return this.setUrlState({view: saved.id});
  }

  // The filter sheet's draft, counted through the newest-call guard. A null draft clears the count.
  async _countDraft(draft) {
    if (!draft) {
      this._draftLatest.invalidate();
      this.resultCount = null;
      return;
    }
    try {
      const outcome = await this._draftLatest(countConversations(draft));
      if (outcome.current) this.resultCount = outcome.value;
    } catch {
      // A failed count keeps the previous count, as the next draft will recount.
    }
  }

  _setDensity(density) {
    const next = DENSITIES.includes(density) ? density : DEFAULT_DENSITY;
    this.density = next;
    try {
      window.localStorage.setItem(DENSITY_KEY, next);
    } catch {
      // Storage is blocked: the choice lasts for this view only.
    }
  }

  render() {
    const data = toRecordsData(this.result, this.state, messages(), {
      basePath: this.basePath,
      error: this.loadError,
      density: this.density,
      resultCount: this.resultCount
    });
    return html`<x-2350307-dashboar-dashboard-boilerplate-records-template
      .data=${data}
      @dbp-records:apply=${(event) => this._apply(event.detail.values, event.detail.source)}
      @dbp-records:view-select=${(event) => this._selectView(event.detail.id)}
      @dbp-records:view-save=${() => this._saveView()}
      @dbp-records:page-change=${(event) =>
        this.setUrlState({page: event.detail.page, size: String(event.detail.pageSize)})}
      @dbp-records:draft-change=${(event) => this._countDraft(event.detail.draft)}
      @dbp-records:density-change=${(event) => this._setDensity(event.detail.density)}
    ></x-2350307-dashboar-dashboard-boilerplate-records-template>`;
  }
}
