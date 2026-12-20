import {pageStory} from '@playbook/story';
import AdminPage from './page.js';
import {encodeConditions} from '../../data/admin-query.js';

const PAGE_PATH = '/admin';

export default {
  title: 'Pages/Admin',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

const admin = (options) => pageStory(AdminPage, {pagePath: PAGE_PATH, ...options});

export const Default = {...admin()};

// The second tab, with one condition: a taxonomy entry whose JTBD tag is "Get support".
export const DeepLinked = {
  ...admin({
    query: {
      tab: 'taxonomy',
      query: encodeConditions([{field: 'jtbd', operator: 'equals', value: 'Get support'}])
    }
  })
};

// A condition that matches no widget: the table shows its empty state.
export const Empty = {
  ...admin({query: {query: encodeConditions([{field: 'source', operator: 'contains', value: 'zzz-no-match'}])}})
};

export const InvalidUrl = {...admin({query: {tab: 'nope', page: 'abc', query: 'evil:drop:x'}})};

// Latency: the first value is this story's own load; the Config tab's answer takes 400 ms.
export const SlowTab = {...admin({latency: [0, 400]})};

// The taxonomy tab, where the spec saves a record whose name is already taken.
// The save itself is driven by the spec, which fills the editor.
export const SaveError = {...admin({query: {tab: 'taxonomy'}})};
