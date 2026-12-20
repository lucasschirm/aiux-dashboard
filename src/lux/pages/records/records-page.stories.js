import {pageStory} from '@playbook/story';
import RecordsPage from './page.js';
import {FIRST_CONVERSATION_ID} from '../../data/conversations-mock.js';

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

// A full conversation id matches one conversation: the count reads "1 matching conversation".
export const OneMatch = {...records({query: {q: FIRST_CONVERSATION_ID}})};

// Latency: calls 0 and 1 are the loader's; after Save view, call 2 saves, call 3 lists the views and call 4 (the
// reload's rows) waits 1500 ms, so a push made during that reload runs while the page is still loading.
export const SaveThenPage = {...records({query: {user: 'Lucas.S'}, latency: [0, 0, 0, 0, 1500]})};

// A saved view the list does not have: the page reads it as no view and drops it on the next push.
export const UnknownView = {...records({query: {view: 'nope'}})};
