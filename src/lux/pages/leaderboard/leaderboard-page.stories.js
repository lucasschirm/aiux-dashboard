import {pageStory} from '@playbook/story';
import LeaderboardPage from './page.js';

const page = (query) => pageStory(LeaderboardPage, {query, pagePath: '/leaderboard'});

export default {
  title: 'Pages/Leaderboard',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

export const Default = {...page()};

// Under-performing widget in the default filters: the chip is pressed and the drawer opens on it.
export const DeepLinked = {...page({quick: 'under', widget: 'learning_path_update'})};

// Store widgets are all learn-jobs, so the administer job matches none of them.
export const Empty = {...page({sources: 'Store', jtbd: 'admin'})};

export const InvalidUrl = {
  ...page({
    quick: 'best',
    widget: 'nope',
    source: 'x',
    range: 'yesterday',
    type: 'gadget',
    audience: 'martians',
    sources: 'Nope,Bogus',
    jtbd: 'dance',
    test: 'maybe'
  })
};

export const Live = {...page({source: 'live'})};

// One widget matches (an awareness card from ITSM for the support job), so the count reads in the singular.
export const OneWidget = {...page({type: 'awareness', audience: 'external', sources: 'ITSM', jtbd: 'support'})};
