import {pageStory} from '@playbook/story';
import AnalyticsPage from './page.js';

const page = (query) => pageStory(AnalyticsPage, {query, pagePath: '/analytics'});

export default {
  title: 'Pages/Analytics',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

export const Default = {...page()};

export const DeepLinked = {...page({tab: 'agents', users: 'external'})};

// Unknown cohort in a 7-day period has no data: every section shows its empty view.
export const Empty = {...page({range: 'last-7', users: 'unknown'})};

export const InvalidUrl = {...page({tab: 'secret', range: 'x', users: 'martians'})};
