import {i18n} from '@servicenow/aiux/aiux-services';
import {formatValue} from '../../components/shared/format.js';

// Every translatable string of the Records page. Strings with values use
// placeholders; numbers go through formatValue. Conversation titles, user names
// and agent names are mock data and are not translated.
export function messages() {
  return {
    // Page title and document title.
    title: i18n.getMessage('Records'),
    // Eyebrow above the page title: the section the page belongs to.
    eyebrow: i18n.getMessage('Explore'),
    lead: i18n.getMessage('Search live conversation records and open the full execution trace.'),
    fields: {
      // Translator: the conversation id or URL the user pastes.
      conversation: i18n.getMessage('Conversation'),
      conversationPlaceholder: i18n.getMessage('sys_id or URL'),
      user: i18n.getMessage('User'),
      userPlaceholder: i18n.getMessage('Name or email'),
      agent: i18n.getMessage('Agent'),
      allAgents: i18n.getMessage('All agents'),
      state: i18n.getMessage('State'),
      allStates: i18n.getMessage('All states'),
      timeframe: i18n.getMessage('Timeframe'),
      anyTime: i18n.getMessage('Any time')
    },
    // Filter option labels for the timeframe, in days.
    lastDays: (days) => i18n.getMessage('Last {0} days', [days]),
    stateLabels: {
      open: i18n.getMessage('Open'),
      completed: i18n.getMessage('Completed'),
      faulted: i18n.getMessage('Faulted')
    },
    // Applied filter chips. The values are already translated labels or data.
    chips: {
      conversation: (value) => i18n.getMessage('Conversation: {0}', [value]),
      user: (value) => i18n.getMessage('User: {0}', [value]),
      agent: (name) => i18n.getMessage('Agent: {0}', [name]),
      state: (label) => i18n.getMessage('State: {0}', [label]),
      timeframe: (days) => i18n.getMessage('Last {0} days', [days])
    },
    // Name given to a view saved from the current filters, numbered from the list length.
    viewName: (n) => i18n.getMessage('View {0}', [n]),
    // Two complete messages per count: a count of 1 reads as a singular, every other count as a plural.
    countText: {
      total: (count) =>
        count === 1
          ? i18n.getMessage('1 conversation')
          : i18n.getMessage('{0} conversations', [formatValue(count, 'integer')]),
      matching: (count) =>
        count === 1
          ? i18n.getMessage('1 matching conversation')
          : i18n.getMessage('{0} matching conversations', [formatValue(count, 'integer')])
    },
    // Shown in place of the rows when no conversation exists yet.
    noConversations: i18n.getMessage('Conversations appear here once users start chatting.'),
    // Shown when the applied filters match nothing.
    noMatchHint: i18n.getMessage('Try a wider timeframe or clear the agent filter.'),
    loadError: i18n.getMessage('Could not load conversations.'),
    caption: i18n.getMessage('Conversation records'),
    columns: {
      conversation: i18n.getMessage('Conversation'),
      user: i18n.getMessage('User'),
      state: i18n.getMessage('State'),
      agents: i18n.getMessage('Agents'),
      last: i18n.getMessage('Last activity'),
      trace: i18n.getMessage('Actions')
    },
    handoff: i18n.getMessage('Handoff'),
    openTrace: i18n.getMessage('Open trace'),
    // Caption above the table of a started conversation; the date is formatted in UTC.
    started: (iso) =>
      i18n.getMessage('Started {0}', [formatValue(iso, 'datetime', {timeZone: 'UTC'})])
  };
}
