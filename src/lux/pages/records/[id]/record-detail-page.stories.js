import {pageStory} from '@playbook/story';
import RecordDetailPage from './page.js';
import {FIRST_CONVERSATION_ID} from '../../../data/conversations-mock.js';

// The first conversation always has the failed GSDR tool call, so `gsdr` is a failed node.
const FAILED_NODE_ID = 'gsdr';

export default {
  title: 'Pages/Record Detail',
  parameters: {aiux: {mocks: []}, layout: 'fullscreen'}
};

const detail = (id, options) =>
  pageStory(RecordDetailPage, {params: {id}, pagePath: `/records/${id}`, ...options});

export const Default = {...detail(FIRST_CONVERSATION_ID)};

export const DeepLinked = {...detail(FIRST_CONVERSATION_ID, {query: {view: 'graph', node: FAILED_NODE_ID}})};

export const NotFound = {...detail('nope')};

// A turn the graph does not have reads as All turns.
export const InvalidUrl = {...detail(FIRST_CONVERSATION_ID, {query: {view: 'xray', turn: '9'}})};

// A turn that is not a number and a node the trace does not have: neither is written back by the next push.
export const InvalidTurnNode = {
  ...detail(FIRST_CONVERSATION_ID, {query: {turn: 'abc', node: 'bogus-node'}})
};

// The graph opened on Turn 1: the URL's turn is the label number.
export const DeepLinkedTurn = {
  ...detail(FIRST_CONVERSATION_ID, {query: {view: 'graph', node: FAILED_NODE_ID, turn: '1'}})
};
