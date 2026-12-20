import {pageStory} from '@playbook/story';
import RecordsPage from './page.js';

const PAGE_PATH = '/records';

export default {
  title: 'Pages/Records',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

const records = (options) => pageStory(RecordsPage, {pagePath: PAGE_PATH, ...options});

export const Default = {...records()};

export const DeepLinked = {...records({query: {state: 'faulted', days: '7'}})};

export const Empty = {...records({query: {q: 'zzz-no-match'}})};

export const InvalidUrl = {
  ...records({query: {state: 'melted', agent: 'zz', days: '3', page: 'abc', size: '7'}})
};

// Latency: call 0 and 1 are the loader's (views, rows); call 2 is the first draft count and waits 1500 ms,
// call 3 (the second draft) answers at once. The slow first count must not replace the second.
export const StaleCount = {...records({latency: [0, 0, 1500, 0]})};

export const SavedView = {...records({query: {view: 'cx'}})};
