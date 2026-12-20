import {i18n} from '@servicenow/aiux/aiux-services';

// Every translatable string of the Logs page. Values are passed to the
// template raw; the template formats numbers. Level values (Debug, ...) are
// enum keys; only their labels are translated.
export function messages() {
  return {
    // Page title and document title.
    title: i18n.getMessage('Logs'),
    // Eyebrow above the page title: the section the page belongs to.
    eyebrow: i18n.getMessage('Admin'),
    lead: i18n.getMessage(
      "Today's application messages. Pick a level card to filter by level, and search to highlight matches."
    ),
    // Period shown in the Levels heading, as in "Levels · today".
    period: i18n.getMessage('today'),
    // Level card labels. Translator: these name log severity levels.
    levelLabels: {
      Debug: i18n.getMessage('Debug'),
      Information: i18n.getMessage('Information'),
      Warning: i18n.getMessage('Warning'),
      Error: i18n.getMessage('Error')
    },
    telemetry: {
      meanTime: i18n.getMessage('Mean time'),
      // Describes the window the mean is taken over (the most recent 1,000 timed logs).
      meanSub: i18n.getMessage('Last 1,000 timed logs'),
      // Translator: the slowest method's average duration.
      slowest: i18n.getMessage('Slowest average')
    },
    // Heading of the message table card.
    tableTitle: i18n.getMessage("Today's messages"),
    emptyHeading: i18n.getMessage('No log messages'),
    // Shown when no message was logged today and no filter is active.
    emptyBody: i18n.getMessage('No messages have been logged today.'),
    // Shown when a level or search filter leaves no messages.
    noMatchBody: i18n.getMessage('No messages match your filter.')
  };
}
