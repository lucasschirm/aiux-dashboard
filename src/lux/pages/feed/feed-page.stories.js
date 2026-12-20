import {pageStory} from '@playbook/story';
import {FeedPage} from './page.js';

const PAGE_PATH = '/feed';

export default {
  title: 'Pages/Feed',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

export const Default = {...pageStory(FeedPage, {pagePath: PAGE_PATH})};

// A previewed directory user: the preview banner, the degraded intent notice and Back to my feed.
export const DeepLinked = {...pageStory(FeedPage, {query: {user: 'onecx_user018'}, pagePath: PAGE_PATH})};

// A directory user whose feed has no cards: the template's empty state.
export const Empty = {...pageStory(FeedPage, {query: {user: 'onecx_user030'}, pagePath: PAGE_PATH})};

// An unknown user: the signed-in user's own feed.
export const InvalidUrl = {...pageStory(FeedPage, {query: {user: 'nobody_here'}, pagePath: PAGE_PATH})};
