// Translatable strings of the Leaderboard page. Every string is a literal passed
// to i18n.getMessage; values are parameters, never concatenated. Numbers and
// dates inside a sentence go through the shared formatter, so the view model
// receives ready text without touching Intl itself.
import {i18n} from '@servicenow/aiux/aiux-services';
import {formatValue} from '../../components/shared/format.js';

export function messages() {
  return {
    title: i18n.getMessage('Leaderboard'),
    fmt: {
      integer: (value) => formatValue(value, 'integer'),
      percent: (value, digits) => formatValue(value, 'percent', {digits}),
      number: (value, digits) => formatValue(value, 'number', {digits}),
      dateTime: (iso) => formatValue(iso, 'datetime-year', {timeZone: 'UTC'})
    },
    breadcrumbs: {
      overview: i18n.getMessage('Overview'),
      insights: i18n.getMessage('Insights'),
      leaderboard: i18n.getMessage('Leaderboard')
    },
    heading: i18n.getMessage('Widget leaderboard'),
    lead: i18n.getMessage('Which cards users see, act on and finish, per widget, over the selected period.'),
    preview: i18n.getMessage('Preview'),
    dataAsOf: (text) => i18n.getMessage('Data as of {0}', [text]),
    // Two complete messages: i18n.getMessage has no plural rule, so the count picks one.
    period: (days) =>
      days === 1 ? i18n.getMessage('vs previous day') : i18n.getMessage('vs previous {0} days', [formatValue(days, 'integer')]),
    notices: {
      sample: {
        title: i18n.getMessage('Sample data'),
        message: i18n.getMessage("You're viewing sample data. Values are illustrative until the analytics source is connected.")
      },
      // Two complete messages chosen by count: i18n.getMessage has no plural rule.
      live: {
        title: i18n.getMessage('Partial'),
        message: (rows) =>
          rows === 1
            ? i18n.getMessage('Scan limit reached (1 row). Live mode shows shown and engaged signals only; click, dismiss and completion splits need event logging.')
            : i18n.getMessage('Scan limit reached ({0} rows). Live mode shows shown and engaged signals only; click, dismiss and completion splits need event logging.', [formatValue(rows, 'integer')])
      }
    },
    presets: {
      'last-7': i18n.getMessage('Last 7 days'),
      'last-14': i18n.getMessage('Last 14 days'),
      'last-28': i18n.getMessage('Last 28 days'),
      'last-60': i18n.getMessage('Last 60 days'),
      'last-90': i18n.getMessage('Last 90 days')
    },
    selects: {
      type: {
        label: i18n.getMessage('Widget type'),
        all: i18n.getMessage('All types'),
        action: i18n.getMessage('Action'),
        awareness: i18n.getMessage('Awareness')
      },
      audience: {
        label: i18n.getMessage('Audience'),
        external: i18n.getMessage('External (customers)'),
        internal: i18n.getMessage('Internal (employees)'),
        all: i18n.getMessage('All audiences')
      }
    },
    jtbd: {
      learn: i18n.getMessage('Learn'),
      support: i18n.getMessage('Support'),
      admin: i18n.getMessage('Administer')
    },
    testTraffic: i18n.getMessage('Include test traffic'),
    kpi: {
      signals: i18n.getMessage('Signals received'),
      reached: i18n.getMessage('Users reached'),
      impressions: i18n.getMessage('Impressions'),
      engagement: i18n.getMessage('Engagement rate'),
      completions: i18n.getMessage('Completions'),
      dismissRate: i18n.getMessage('Dismiss rate'),
      noComparison: i18n.getMessage('No comparison')
    },
    funnel: {
      steps: {
        received: i18n.getMessage('Received'),
        shown: i18n.getMessage('Shown'),
        engaged: i18n.getMessage('Engaged'),
        completed: i18n.getMessage('Completed after engaging')
      },
      shareOfReceived: (text) => i18n.getMessage('{0} of received', [text]),
      shareOfShown: (text) => i18n.getMessage('{0} of shown', [text]),
      shareOfEngaged: (text) => i18n.getMessage('{0} of engaged', [text]),
      sideTiles: {
        ownCompletion: i18n.getMessage('Completed on their own'),
        dismissed: i18n.getMessage('Dismissed'),
        expired: i18n.getMessage('Expired'),
        neverShown: i18n.getMessage('Never shown'),
        stillOpen: i18n.getMessage('Still open')
      }
    },
    changes: {
      source: i18n.getMessage('Source: audit history of the widget table.')
    },
    table: {
      caption: (key, type, source) => i18n.getMessage('{0} · {1} · {2}', [key, type, source]),
      note: i18n.getMessage('Outcome metrics use signals received in the period; signals inside the 14-day attribution window are still maturing. Groups smaller than 5 users show “< 5”.')
    },
    quickFilters: {
      all: i18n.getMessage('All widgets'),
      healthy: i18n.getMessage('Top performers'),
      under: i18n.getMessage('Under-performing'),
      ignored: i18n.getMessage('Ignored'),
      rejected: i18n.getMessage('Most dismissed'),
      dormant: i18n.getMessage('Dormant'),
      hidden: i18n.getMessage('Never shown'),
      low: i18n.getMessage('Low sample')
    },
    health: {
      healthy: {
        label: i18n.getMessage('Healthy'),
        suggestion: i18n.getMessage('Keep as is; consider a higher boost tier.')
      },
      under: {
        label: i18n.getMessage('Under-performing'),
        suggestion: i18n.getMessage('Rewrite the title and call to action; engagement is below the portfolio median.')
      },
      ignored: {
        label: i18n.getMessage('Ignored'),
        suggestion: i18n.getMessage('Users see it but rarely act. Check intent targeting.')
      },
      rejected: {
        label: i18n.getMessage('Rejected'),
        suggestion: i18n.getMessage('High dismiss rate. Narrow eligibility or pause the campaign.')
      },
      hidden: {
        label: i18n.getMessage('Never shown'),
        suggestion: i18n.getMessage('Signals arrive but the card never ranks high enough to show. Review the boost tier.')
      },
      dormant: {
        label: i18n.getMessage('Dormant'),
        suggestion: i18n.getMessage('Activity is falling. Confirm the source system still sends signals.')
      },
      low: {
        label: i18n.getMessage('Low sample'),
        suggestion: i18n.getMessage('Fewer than 30 impressions. Wait for more data before acting.')
      }
    },
    types: {
      action: i18n.getMessage('Action'),
      awareness: i18n.getMessage('Awareness')
    },
    lifecycle: {
      received: i18n.getMessage('Received'),
      shown: i18n.getMessage('Shown'),
      engaged: i18n.getMessage('Engaged'),
      completed: i18n.getMessage('Completed'),
      dismissed: i18n.getMessage('Dismissed')
    },
    channels: {
      ctaLink: i18n.getMessage('CTA link'),
      ctaButton: i18n.getMessage('CTA button'),
      assistant: i18n.getMessage('Assistant handoff'),
      tagLink: i18n.getMessage('Tag link'),
      dismiss: i18n.getMessage('Dismiss')
    }
  };
}
