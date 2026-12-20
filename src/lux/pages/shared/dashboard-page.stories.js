import {html, nothing} from 'lit';
import {i18n} from '@servicenow/aiux/aiux-services';
import {decorators} from '@servicenow/aiux/aiux-components-core';
import {pageStory} from '@playbook/story';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {DashboardPage} from './dashboard-page.js';
import {mockLatency} from '../../data/mock/latency.js';
import {matchesText, paginate} from '../../data/query.js';

const {global} = decorators;

// A small page that exercises the base class: URL state, a loader, shallow
// navigation, a search with a slow response and Back. Not a route page.
const TAG = 'x-2350307-dashboar-dashboard-boilerplate-demo-page';
const PAGE_PATH = '/demo';
const PAGE_SIZE = 5;

// Odd entries are level a, even entries are level b: 12 each, 24 in total.
const ENTRIES = Array.from({length: 24}, (_, index) => ({
  level: index % 2 === 0 ? 'a' : 'b',
  name: `Entry ${index + 1}`
}));

@global(false)
class DemoPage extends DashboardPage(AIUXElement) {
  static urlSchema = {
    level: {type: 'enum', values: ['a', 'b'], default: null},
    q: {type: 'string', default: ''},
    page: {type: 'int', default: 1, min: 1},
    fail: {type: 'bool', default: false},
    // A presentation key: which entry is highlighted. It never changes the data.
    pick: {type: 'string', default: ''}
  };

  static dataKeys = ['level', 'q', 'page', 'fail'];

  // An entry that is not on the current page is not a valid pick.
  static canonicalState(state, result) {
    return result?.items?.includes(state.pick) ? state : {...state, pick: ''};
  }

  static loads = 0;

  static title() {
    return i18n.getMessage('Demo page');
  }

  static async loadResult(state) {
    DemoPage.loads += 1;
    await mockLatency();
    if (state.fail) throw new Error('Demo load failed');
    const matching = ENTRIES.filter(
      (entry) => state.level === null || entry.level === state.level
    ).filter((entry) => matchesText(entry, ['name'], state.q));
    const {rows, page, pageCount, total} = paginate(matching, state.page, PAGE_SIZE);
    return {items: rows.map((entry) => entry.name), page, pageCount, total};
  }

  render() {
    const {level, q} = this.state;
    const result = this.result ?? {items: [], page: this.state.page, pageCount: 1};
    return html`
      <div>
        <h1>${i18n.getMessage('Demo page')}</h1>
        <button
          type="button"
          aria-pressed=${level === 'a' ? 'true' : 'false'}
          @click=${() => this.setUrlState({level: 'a'})}
        >
          ${i18n.getMessage('Level a')}
        </button>
        <button type="button" @click=${() => this.setUrlState({page: this.state.page + 1})}>
          ${i18n.getMessage('Next page')}
        </button>
        <label>
          ${i18n.getMessage('Search')}
          <input
            type="search"
            .value=${q}
            @search=${(event) => this.setUrlState({q: event.target.value}, {replace: true})}
          />
        </label>
        <button type="button" @click=${() => this.setUrlState({fail: true})}>
          ${i18n.getMessage('Break the next load')}
        </button>
        <button type="button" @click=${() => this.setUrlState({pick: result.items[0] ?? ''}, {replace: true})}>
          ${i18n.getMessage('Pick the first entry')}
        </button>
        <p>${i18n.getMessage('Page {0} of {1}', [result.page, result.pageCount])}</p>
        <p data-testid="loads">${DemoPage.loads}</p>
        ${this.loadError
          ? html`<p role="alert">${i18n.getMessage('Could not load the entries.')}</p>`
          : nothing}
        <ul>
          ${result.items.map((name) => html`<li>${name}</li>`)}
        </ul>
      </div>
    `;
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, DemoPage);

const demo = (query = {}, latency = []) =>
  pageStory(DemoPage, {query, pagePath: PAGE_PATH, latency});

export default {
  title: 'Pages/Shared/Dashboard Page',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

export const Default = {...demo()};

export const DeepLinked = {...demo({level: 'b', page: '2'})};

export const InvalidUrl = {...demo({level: 'zzz', page: 'abc'})};

// The loader fails: the page shows its alert and no entries.
export const LoadError = {...demo({fail: 'true'})};

// Latency: the first value is this story's own loader call; the two searches
// that follow are slow, then fast. A stale response must not overwrite the newer one.
export const Race = {...demo({}, [0, 400, 0])};

// A hand-edited pick that is not on the page: the page shows no pick and never writes it back.
export const JunkPick = {...demo({pick: 'Entry 99'})};
