// Translatable strings of the Overview page. Every string is an i18n.getMessage
// literal. Composed values (dates, percentages, durations, counts) go through the
// shared formatter here, so the view model stays pure and receives finished text.
import {i18n} from '@servicenow/aiux/aiux-services';
import {formatValue} from '../../components/shared/format.js';

const day = (value) => formatValue(value, 'date');

export function messages() {
  return {
    title: i18n.getMessage('Overview'),
    eyebrow: i18n.getMessage('Workspace'),
    lead: i18n.getMessage('How conversations, agents and outcomes are trending. Every number links to the records behind it.'),
    presets: {
      'last-7': i18n.getMessage('Last 7 days'),
      'last-14': i18n.getMessage('Last 14 days'),
      'last-28': i18n.getMessage('Last 28 days'),
      'last-60': i18n.getMessage('Last 60 days'),
      'last-90': i18n.getMessage('Last 90 days')
    },
    usersLabel: i18n.getMessage('Users'),
    cohortOptions: {
      all: i18n.getMessage('All users'),
      internal: i18n.getMessage('Internal users'),
      external: i18n.getMessage('External users'),
      unknown: i18n.getMessage('Unknown cohort')
    },
    compareLabel: i18n.getMessage('Compare to previous period'),
    refreshLabel: i18n.getMessage('Refresh data'),
    periodText: (start, end, previousStart, previousEnd) =>
      i18n.getMessage('Selected: {0} – {1} (UTC), compared with {2} – {3}.', [
        day(start),
        day(end),
        day(previousStart),
        day(previousEnd)
      ]),
    periodOnlyText: (start, end) => i18n.getMessage('Selected: {0} – {1} (UTC).', [day(start), day(end)]),
    dataThrough: (asOf) => i18n.getMessage('Data through {0}', [formatValue(asOf, 'datetime-year')]),
    statusDelayed: i18n.getMessage('Analytics delayed · View details'),
    statusCurrent: i18n.getMessage('Analytics up to date · View details'),
    refreshFailed: i18n.getMessage('Could not refresh. Showing the last data.'),
    // Plurals: AIUX i18n has no ICU plural, so each count has its own complete message.
    comparedWith: (days) =>
      days === 1
        ? i18n.getMessage('Compared with the previous day')
        : i18n.getMessage('Compared with the previous {0} days', [formatValue(days, 'integer')]),
    linkRecords: i18n.getMessage('Records'),
    linkErrors: i18n.getMessage('View errors'),
    kpi: {
      conversations: i18n.getMessage('Conversations'),
      runs: i18n.getMessage('Agent runs started'),
      failureRate: i18n.getMessage('Technical failure rate'),
      duration: i18n.getMessage('Median run duration')
    },
    activeUsers: (count) =>
      count === 1
        ? i18n.getMessage('{0} active user', [formatValue(count, 'integer')])
        : i18n.getMessage('{0} active users', [formatValue(count, 'integer')]),
    completed: (count) => i18n.getMessage('{0} completed', [formatValue(count, 'integer')]),
    failedCount: (count) => i18n.getMessage('{0} failed or timed out', [formatValue(count, 'integer')]),
    p95: (ms) => i18n.getMessage('p95 {0}', [formatValue(ms, 'duration')]),
    help: {
      body: i18n.getMessage('Calculated for the selected period.')
    },
    trend: {
      heading: i18n.getMessage('Agent runs per day'),
      description: i18n.getMessage('Technical failures shown below on their own scale'),
      label: i18n.getMessage('Agent runs per day'),
      legendRuns: i18n.getMessage('Agent runs'),
      legendFailures: i18n.getMessage('Technical failures'),
      legendPrevious: i18n.getMessage('Previous period'),
      tableCaption: i18n.getMessage('Agent runs and failures per day'),
      columns: {
        date: i18n.getMessage('Date (UTC)'),
        runs: i18n.getMessage('Agent runs'),
        failed: i18n.getMessage('Failures'),
        rate: i18n.getMessage('Failure rate')
      }
    },
    health: {
      heading: i18n.getMessage('Health score'),
      description: (signals, target) =>
        i18n.getMessage('Weighted from {0} signals · target {1}', [
          formatValue(signals, 'integer'),
          formatValue(target, 'integer')
        ]),
      healthy: i18n.getMessage('Healthy'),
      belowTarget: i18n.getMessage('Below target'),
      subscores: {
        reliability: i18n.getMessage('Reliability'),
        resolution: i18n.getMessage('Resolution'),
        engagement: i18n.getMessage('Engagement'),
        costEfficiency: i18n.getMessage('Cost efficiency')
      }
    },
    topAgents: {
      heading: i18n.getMessage('Top agents'),
      description: i18n.getMessage('conversations · counts overlap, don’t sum'),
      all: (count) =>
        count === 1
          ? i18n.getMessage('All {0} agent', [formatValue(count, 'integer')])
          : i18n.getMessage('All {0} agents', [formatValue(count, 'integer')])
    },
    modelCost: {
      heading: i18n.getMessage('Model cost'),
      description: i18n.getMessage('Estimated from token usage — not billed spend'),
      estimate: i18n.getMessage('Estimate'),
      labels: {
        large: i18n.getMessage('Large model'),
        small: i18n.getMessage('Small model'),
        embedding: i18n.getMessage('Embedding model'),
        guardrail: i18n.getMessage('Guardrail model')
      },
      tokens: (count) => i18n.getMessage('{0} tok', [formatValue(count, 'compact')]),
      money: (value) => formatValue(value, 'currency'),
      noPriceNote: i18n.getMessage('Some models have no configured price, so the total is partial.')
    },
    outcomes: {
      heading: i18n.getMessage('Question outcomes'),
      description: (answered) =>
        answered === 1
          ? i18n.getMessage('{0} question answered', [formatValue(answered, 'integer')])
          : i18n.getMessage('{0} questions answered', [formatValue(answered, 'integer')]),
      resolvedRate: i18n.getMessage('resolved click rate'),
      labels: {
        resolved: i18n.getMessage('Resolved'),
        createCase: i18n.getMessage('Create a case'),
        notResolved: i18n.getMessage('Not resolved'),
        noAction: i18n.getMessage('No action')
      }
    },
    attention: {
      heading: i18n.getMessage('Needs attention'),
      openCount: (count) => i18n.getMessage('{0} open', [formatValue(count, 'integer')]),
      emptyText: i18n.getMessage('Nothing needs attention'),
      toolTitle: (rate, tool) =>
        i18n.getMessage('Tool error rate {0} on “{1}”', [formatValue(rate, 'percent', {digits: 1}), tool]),
      toolMeta: (threshold, days, errors, executions) =>
        days === 1
          ? i18n.getMessage('Above the {0}% monitor threshold for 1 day · {1} of {2} executions', [
              formatValue(threshold, 'integer'),
              formatValue(errors, 'integer'),
              formatValue(executions, 'integer')
            ])
          : i18n.getMessage('Above the {0}% monitor threshold for {1} days · {2} of {3} executions', [
              formatValue(threshold, 'integer'),
              formatValue(days, 'integer'),
              formatValue(errors, 'integer'),
              formatValue(executions, 'integer')
            ]),
      snapshotTitle: (minutes) =>
        i18n.getMessage('Analytics snapshot is {0} minutes behind', [formatValue(minutes, 'integer')]),
      snapshotMeta: i18n.getMessage('Numbers stay visible; the newest conversations may be missing'),
      intentTitle: (users) =>
        users === 1
          ? i18n.getMessage('Intent matching unavailable for 1 user')
          : i18n.getMessage('Intent matching unavailable for {0} users', [formatValue(users, 'integer')]),
      intentMeta: i18n.getMessage('Cards are still ranked, without intent signals'),
      widgetsTitle: (count, days) => {
        const shown = formatValue(count, 'integer');
        const span = formatValue(days, 'integer');
        if (count === 1) {
          return days === 1
            ? i18n.getMessage('{0} widget was never shown in 1 day', [shown])
            : i18n.getMessage('{0} widget was never shown in {1} days', [shown, span]);
        }
        return days === 1
          ? i18n.getMessage('{0} widgets were never shown in 1 day', [shown])
          : i18n.getMessage('{0} widgets were never shown in {1} days', [shown, span]);
      },
      widgetsMeta: (first, second) => i18n.getMessage('“{0}” and “{1}”', [first, second]),
      investigate: i18n.getMessage('Investigate'),
      details: i18n.getMessage('Details'),
      openFeed: i18n.getMessage('Open feed'),
      leaderboard: i18n.getMessage('Leaderboard')
    },
    recent: {
      heading: i18n.getMessage('Recent conversations'),
      viewAll: i18n.getMessage('View all'),
      emptyText: i18n.getMessage('No conversations yet'),
      outcomes: {
        open: i18n.getMessage('Open'),
        resolved: i18n.getMessage('Resolved'),
        failed: i18n.getMessage('Failed')
      },
      conversationMeta: (user, agent) => i18n.getMessage('{0} · {1}', [user, agent])
    }
  };
}
