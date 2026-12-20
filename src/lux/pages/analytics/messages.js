// Translatable strings of the Analytics page. Every string is a literal passed
// to i18n.getMessage; values are parameters, never concatenated. Formatting of
// numbers and dates goes through the shared formatter (locale-aware), so the
// view model receives ready text without touching Intl itself.
import {i18n} from '@servicenow/aiux/aiux-services';
import {formatValue} from '../../components/shared/format.js';

export function messages() {
  return {
    fmt: {
      integer: (value) => formatValue(value, 'integer'),
      percent: (value, digits) => formatValue(value, 'percent', {digits}),
      dateTime: (iso) => formatValue(iso, 'datetime-year', {timeZone: 'UTC'})
    },
    breadcrumbs: {
      overview: i18n.getMessage('Overview'),
      insights: i18n.getMessage('Insights'),
      analytics: i18n.getMessage('Analytics')
    },
    heading: i18n.getMessage('Conversation analytics'),
    lead: i18n.getMessage('Conversations, agent activity, tool performance and user outcomes for the selected cohort.'),
    dataThrough: (text) => i18n.getMessage('Data through {0}', [text]),
    // Two complete messages per count form: i18n.getMessage has no plural rule.
    dataQuality: (count) =>
      count === 1
        ? i18n.getMessage('Data quality: 1 notice')
        : i18n.getMessage('Data quality: {0} notices', [formatValue(count, 'integer')]),
    period: (start, endExclusive) =>
      i18n.getMessage('Applied period (UTC): {0} 00:00 to {1} 00:00 (end exclusive)', [start, endExclusive]),
    refresh: i18n.getMessage('Refresh'),
    presets: {
      'last-7': i18n.getMessage('Last 7 days'),
      'last-14': i18n.getMessage('Last 14 days'),
      'last-28': i18n.getMessage('Last 28 days'),
      'last-60': i18n.getMessage('Last 60 days'),
      'last-90': i18n.getMessage('Last 90 days')
    },
    users: {
      label: i18n.getMessage('Users'),
      all: i18n.getMessage('All users'),
      internal: i18n.getMessage('Internal'),
      external: i18n.getMessage('External'),
      unknown: i18n.getMessage('Unknown cohort'),
      resetAction: i18n.getMessage('Reset period and users')
    },
    tabs: {
      overview: i18n.getMessage('Overview'),
      agents: i18n.getMessage('Agents'),
      tools: i18n.getMessage('Tools'),
      conversations: i18n.getMessage('Conversations'),
      quality: i18n.getMessage('Quality')
    },
    engagement: {
      heading: i18n.getMessage('Engagement'),
      activeUsers: i18n.getMessage('Users active in chat'),
      activeUsersSub: i18n.getMessage('Distinct users in the loaded cohort'),
      flow1: i18n.getMessage('Started flow 1 (resolve)'),
      flow2: i18n.getMessage('Started flow 2 (case)'),
      flowSub: (agent, users) =>
        users === 1
          ? i18n.getMessage('{0} · 1 user', [agent])
          : i18n.getMessage('{0} · {1} users', [agent, formatValue(users, 'integer')]),
      asked: i18n.getMessage('Asked a question'),
      askedSub: i18n.getMessage('Users with a run by either agent')
    },
    flow1: {
      heading: i18n.getMessage('Flow 1 · Resolve an issue'),
      note: i18n.getMessage('Rates use answered questions as the denominator'),
      rateHelp: i18n.getMessage('Rates use answered questions as the denominator.'),
      asked: i18n.getMessage('Questions asked'),
      askedSub: (answered, users) =>
        users === 1
          ? i18n.getMessage('{0} answered · 1 user', [formatValue(answered, 'integer')])
          : i18n.getMessage('{0} answered · {1} users', [formatValue(answered, 'integer'), formatValue(users, 'integer')]),
      resolved: i18n.getMessage('Resolved'),
      resolvedSub: i18n.getMessage('“This resolved my issue”'),
      createCase: i18n.getMessage('Create a case'),
      createCaseSub: i18n.getMessage('Clicked after an answer'),
      notResolved: i18n.getMessage('Not resolved'),
      notResolvedSub: i18n.getMessage('“This didn’t resolve my issue”'),
      noAction: i18n.getMessage('No action'),
      noActionSub: (typed) => i18n.getMessage('No button choice · {0} typed instead', [typed])
    },
    sources: {
      heading: i18n.getMessage('Where answers came from'),
      description: i18n.getMessage('Share of questions by answer source'),
      names: {
        similar: i18n.getMessage('Similar issue'),
        knowledge: i18n.getMessage('Knowledge articles'),
        additional: i18n.getMessage('Additional sources'),
        none: i18n.getMessage('No answer')
      },
      tableCaption: i18n.getMessage('Answer sources by outcome'),
      columns: {
        source: i18n.getMessage('Source'),
        questions: i18n.getMessage('Questions'),
        share: i18n.getMessage('Share'),
        resolved: i18n.getMessage('Resolved'),
        createCase: i18n.getMessage('Create case'),
        notResolved: i18n.getMessage('Not resolved'),
        noAction: i18n.getMessage('No action')
      },
      best: i18n.getMessage('best'),
      top: i18n.getMessage('top'),
      note: i18n.getMessage('best: highest resolved rate · top: highest create-a-case rate · * For no answer: share of questions where the Create a case button was shown.')
    },
    flow2: {
      heading: i18n.getMessage('Flow 2 · Manage my case'),
      topicNumber: (number) => i18n.getMessage('Topic {0}', [number]),
      unit: i18n.getMessage('conversations'),
      topics: {
        overview: i18n.getMessage('Case overview'),
        awaiting: i18n.getMessage('Awaiting information'),
        solution: i18n.getMessage('Solution response'),
        link: i18n.getMessage('Link instance'),
        watch: i18n.getMessage('Watchlist')
      },
      panels: {
        overviewTitle: i18n.getMessage('Case overview outcomes'),
        overviewDescription: i18n.getMessage('Each lookup conversation lands in exactly one box, based on how far the user got.'),
        awaitingTitle: i18n.getMessage('Awaiting information funnel'),
        awaitingDescription: i18n.getMessage('Conversations where the case was waiting on the user.'),
        solutionTitle: i18n.getMessage('Solution proposed funnels'),
        solutionDescription: i18n.getMessage('Accept and reject paths, each starting from conversations where a solution was proposed.'),
        linkTitle: i18n.getMessage('Link instance funnel'),
        watchTitle: i18n.getMessage('Watchlist funnel'),
        verifiedDescription: i18n.getMessage('From the recorded topic to a verified change.')
      },
      levels: {
        viewedOnly: {label: i18n.getMessage('Viewed cases only'), description: i18n.getMessage('First query, no further action')},
        narrowed: {label: i18n.getMessage('Narrowed, no summary'), description: i18n.getMessage('Asked again or filtered, never summarized')},
        summarized: {label: i18n.getMessage('Summarized'), description: i18n.getMessage('Clicked Summarize at least once')},
        redirected: {label: i18n.getMessage('Redirected to portal'), description: i18n.getMessage('A case link was offered')},
        both: {label: i18n.getMessage('Summarized and redirected'), description: i18n.getMessage('Both, in any order')}
      },
      steps: {
        solutionProposed: i18n.getMessage('Solution proposed'),
        openedCase: i18n.getMessage('Opened case'),
        clickedAccept: i18n.getMessage('Clicked accept'),
        changeApplied: i18n.getMessage('Change applied'),
        clickedReject: i18n.getMessage('Clicked reject'),
        commentPosted: i18n.getMessage('Comment posted'),
        topicRecorded: i18n.getMessage('Topic recorded'),
        actionOffered: i18n.getMessage('Action offered'),
        actionClicked: i18n.getMessage('Action clicked'),
        changeAttempts: i18n.getMessage('Change attempts'),
        applied: i18n.getMessage('Applied'),
        notApplied: i18n.getMessage('Not applied'),
        unverified: i18n.getMessage('Unverified')
      },
      funnels: {
        accept: i18n.getMessage('Accept'),
        reject: i18n.getMessage('Reject'),
        linkInstance: i18n.getMessage('Link instance'),
        outcomeVerification: i18n.getMessage('Outcome verification'),
        updateWatchlist: i18n.getMessage('Update watchlist')
      },
      emptyHeading: i18n.getMessage('No conversations for this topic'),
      emptyBody: i18n.getMessage('Nothing matched in the selected period. Try a longer timeframe or all users.')
    },
    agents: {
      heading: i18n.getMessage('Agent performance'),
      description: (count) =>
        count === 1
          ? i18n.getMessage('1 distinct conversation. Agent counts overlap and must not be summed.')
          : i18n.getMessage('{0} distinct conversations. Agent counts overlap and must not be summed.', [formatValue(count, 'integer')]),
      search: i18n.getMessage('Search agents'),
      show: i18n.getMessage('Show'),
      sort: i18n.getMessage('Sort'),
      showOptions: {
        all: i18n.getMessage('All agents'),
        failed: i18n.getMessage('With failed runs'),
        unknown: i18n.getMessage('With unknown statuses')
      },
      sortOptions: {
        runs: i18n.getMessage('Sort: Runs'),
        failed: i18n.getMessage('Sort: Failed runs'),
        median: i18n.getMessage('Sort: Median duration')
      },
      columns: {
        name: i18n.getMessage('Agent'),
        conv: i18n.getMessage('Conversations'),
        runs: i18n.getMessage('Runs started'),
        done: i18n.getMessage('Completed'),
        failed: i18n.getMessage('Failed'),
        median: i18n.getMessage('Median duration')
      },
      total: i18n.getMessage('Cohort total')
    },
    tools: {
      heading: i18n.getMessage('Tool health'),
      search: i18n.getMessage('Search tools'),
      searchPlaceholder: i18n.getMessage('Search tools or errors'),
      noticeTitle: (count) =>
        count === 1
          ? i18n.getMessage('1 tool execution in this cohort')
          : i18n.getMessage('{0} tool executions in this cohort', [formatValue(count, 'integer')]),
      noticeBody: (shared) =>
        i18n.getMessage('{0} of them ran in shared or no-run plans. Tool metrics are linked to plans, so totals per agent must not be summed.', [shared]),
      columns: {
        name: i18n.getMessage('Tool'),
        count: i18n.getMessage('Executions'),
        errors: i18n.getMessage('Errors'),
        rate: i18n.getMessage('Error rate'),
        avg: i18n.getMessage('Avg'),
        p95: i18n.getMessage('P95'),
        err: i18n.getMessage('Top error')
      }
    },
    placeholders: {
      conversationsHeading: i18n.getMessage('Conversations open in Records'),
      conversationsBody: i18n.getMessage('This tab uses the shared Records list with your period, cohort and agent focus already applied, so filters, saved views and export behave the same everywhere.'),
      conversationsCta: i18n.getMessage('Open Records'),
      qualityHeading: i18n.getMessage('Quality reviews and monitors'),
      qualityBody: i18n.getMessage('Queue conversations for human review and set threshold monitors (for example, tool error rate ≥ 5%). This uses the Admin CRUD pattern: a form drawer, a records table and a manual Evaluate now action.'),
      qualityCta: i18n.getMessage('See the CRUD pattern')
    }
  };
}
