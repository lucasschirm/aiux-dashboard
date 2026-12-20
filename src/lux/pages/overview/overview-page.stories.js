import {pageStory} from '@playbook/story';
import OverviewPage from './page.js';

const PAGE_PATH = '/overview';
const demo = (query = {}) => pageStory(OverviewPage, {query, pagePath: PAGE_PATH});

export default {
  title: 'Pages/Overview',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

export const Default = {...demo()};

export const DeepLinked = {...demo({range: 'last-7', users: 'internal'})};

// The unknown cohort has no traffic in the mock: every section shows its empty state.
export const Empty = {...demo({users: 'unknown'})};

export const InvalidUrl = {...demo({range: '2026-13-40..x', users: 'martians'})};

// A custom span: the period is the URL's dates, with no preset token.
export const CustomRange = {...demo({range: '2026-12-01..2026-12-10'})};

// A one-day span: the comparison and attention texts use the singular wording.
export const OneDay = {...demo({range: '2026-12-10..2026-12-10'})};
