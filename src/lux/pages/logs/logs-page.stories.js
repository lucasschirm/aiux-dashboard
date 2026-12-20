import {pageStory} from '@playbook/story';
import LogsPage from './page.js';

const PAGE_PATH = '/logs';

export default {
  title: 'Pages/Logs',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

const logs = (options) => pageStory(LogsPage, {pagePath: PAGE_PATH, ...options});

export const Default = {...logs()};

export const DeepLinked = {...logs({query: {level: 'Error', q: 'timeout'}})};

export const Empty = {...logs({query: {q: 'zzz-no-match'}})};

export const InvalidUrl = {...logs({query: {level: 'Fatal', page: 'abc', sort: 'nope:up'}})};

// Latency: the first value is this story's own load; the search for "timeout"
// answers after 1500 ms, the search for "retry" at once. The slow answer must
// not replace the newer one.
export const RaceSearch = {...logs({latency: [0, 1500, 0]})};
