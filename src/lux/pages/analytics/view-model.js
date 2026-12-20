// Maps the Analytics service result and URL state to the analytics-template
// data. Pure: no AIUX or lit imports, so node:test covers it. Text comes from
// the messages object (messages.js); numbers stay raw except where the template
// takes preformatted text (tile values, rates, shares).
import {rangeFromParam, rangePresets} from '../../data/range.js';
import {MOCK_NOW} from '../../data/mock/now.js';

export const TABS = Object.freeze(['overview', 'agents', 'tools', 'conversations', 'quality']);
export const USERS = Object.freeze(['all', 'internal', 'external', 'unknown']);
/** Id of the users select in the filter bar; the page maps it to the `users` URL param. */
export const USERS_SELECT_ID = 'cohort';

const DASH = '—';
const TOPIC_ORDER = ['overview', 'awaiting', 'solution', 'link', 'watch'];

// Board rule: error rate above 5% is an error badge, above 1% a warning, otherwise neutral.
const rateTone = (rate) => (rate > 0.05 ? 'error' : rate > 0.01 ? 'warning' : 'neutral');

// Next calendar day of an ISO date (UTC), so the period text can show an exclusive end.
function nextDay(iso) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}

// The answering source with the highest value of `key`, or null. The no-answer
// source has no resolved rate, so it never wins the best or top tags.
function bestSource(sources, key) {
  let best = null;
  for (const source of sources) {
    if (source.rates.resolved === null) continue;
    const value = source.rates[key];
    if (value === null || value === undefined) continue;
    if (best === null || value > best.rates[key]) best = source;
  }
  return best ? best.id : null;
}

const ratio = (part, whole) => (whole > 0 ? part / whole : null);

function emptyPanel(m, title, description) {
  return {
    kind: 'empty',
    title,
    description,
    empty: {heading: m.flow2.emptyHeading, body: m.flow2.emptyBody, actionLabel: m.users.resetAction}
  };
}

// Topic panels. A result with no data (or the awaiting topic, which never has conversations) shows the empty view with its action.
function topicPanels(r, m) {
  const f = m.flow2.panels;
  const titles = {overview: f.overviewTitle, awaiting: f.awaitingTitle, solution: f.solutionTitle, link: f.linkTitle, watch: f.watchTitle};
  const descriptions = {
    overview: f.overviewDescription,
    awaiting: f.awaitingDescription,
    solution: f.solutionDescription,
    link: f.verifiedDescription,
    watch: f.verifiedDescription
  };
  if (!r || r.empty) {
    return Object.fromEntries(TOPIC_ORDER.map((id) => [id, emptyPanel(m, titles[id], descriptions[id])]));
  }
  const o = r.overview;
  const total = o.topics.overview;
  const box = (key) => {
    const level = m.flow2.levels[key];
    const value = o.outcomes[key];
    return {label: level.label, description: level.description, value, pct: ratio(value, total) ?? 0, tone: 'success'};
  };
  const steps = (labels, values) => labels.map((label, index) => ({label, value: values[index]}));
  const s = m.flow2.steps;
  const n = m.flow2.funnels;
  return {
    overview: {
      kind: 'levels',
      title: f.overviewTitle,
      description: f.overviewDescription,
      levels: [
        {boxes: [box('viewedOnly')]},
        {boxes: [box('narrowed')]},
        {boxes: [box('summarized'), box('redirected'), box('both')]}
      ]
    },
    awaiting: emptyPanel(m, f.awaitingTitle, f.awaitingDescription),
    solution: {
      kind: 'funnels',
      title: f.solutionTitle,
      description: f.solutionDescription,
      funnels: [
        {
          title: n.accept,
          steps: steps([s.solutionProposed, s.openedCase, s.clickedAccept, s.changeApplied], o.funnels.solution.accept)
        },
        {
          title: n.reject,
          steps: steps([s.solutionProposed, s.openedCase, s.clickedReject, s.commentPosted], o.funnels.solution.reject)
        }
      ]
    },
    link: {
      kind: 'funnels',
      title: f.linkTitle,
      description: f.verifiedDescription,
      funnels: [
        {title: n.linkInstance, steps: steps([s.topicRecorded, s.actionOffered, s.actionClicked, s.changeApplied], o.funnels.link.flow)},
        {
          title: n.outcomeVerification,
          showDrop: false,
          steps: steps([s.changeAttempts, s.applied, s.notApplied, s.unverified], o.funnels.link.verify)
        }
      ]
    },
    watch: {
      kind: 'funnels',
      title: f.watchTitle,
      description: f.verifiedDescription,
      funnels: [
        {title: n.updateWatchlist, steps: steps([s.topicRecorded, s.actionOffered, s.actionClicked, s.changeApplied], o.funnels.watch.flow)},
        {
          title: n.outcomeVerification,
          showDrop: false,
          steps: steps([s.changeAttempts, s.applied, s.notApplied, s.unverified], o.funnels.watch.verify)
        }
      ]
    }
  };
}

// Overview sections. With no result the sections carry only their state; the template shows the state view.
function overviewData(r, state, m) {
  if (!r) {
    return {
      engagement: {state, items: []},
      flow1: {state, heading: m.flow1.heading, tiles: []},
      sources: {state, heading: m.sources.heading, description: m.sources.description, segments: [], table: {columns: [], rows: []}},
      flow2: {state, heading: m.flow2.heading, topics: [], panels: {}}
    };
  }
  const o = r.overview;
  const q = o.questions;
  // Counts go to the messages raw: a sentence picks its one or other form by count (messages.js).
  const flowUsers = o.flowUsers;
  const pct = (value, digits = 0) => (value === null ? DASH : m.fmt.percent(value, digits));
  const rate = (count) => ratio(count, q.answered);
  const sourceTotal = o.sources.reduce((total, source) => total + source.questions, 0);
  const bestRes = bestSource(o.sources, 'resolved');
  const topCc = bestSource(o.sources, 'createCase');
  const sourceRows = o.sources.map((source) => {
    const rates = source.rates;
    return {
      id: source.id,
      name: m.sources.names[source.id],
      q: source.questions,
      share: pct(ratio(source.questions, sourceTotal)),
      res: pct(rates.resolved),
      resTag: source.id === bestRes ? 'best' : '',
      cc: source.id === 'none' ? `${pct(rates.createCase)}*` : pct(rates.createCase),
      ccTag: source.id === topCc ? 'top' : '',
      nr: pct(rates.notResolved),
      na: pct(rates.noAction)
    };
  });
  return {
    engagement: {
      state,
      items: [
        {label: m.engagement.activeUsers, value: o.activeUsers, format: 'integer', sub: m.engagement.activeUsersSub},
        {label: m.engagement.flow1, value: o.flow1Starts, format: 'integer', sub: m.engagement.flowSub(o.flowAgents.flow1, flowUsers)},
        {label: m.engagement.flow2, value: o.flow2Starts, format: 'integer', sub: m.engagement.flowSub(o.flowAgents.flow2, flowUsers)},
        {label: m.engagement.asked, value: o.activeUsers, format: 'integer', sub: m.engagement.askedSub}
      ]
    },
    flow1: {
      state,
      heading: m.flow1.heading,
      note: m.flow1.note,
      tiles: [
        {
          label: m.flow1.asked,
          valueText: m.fmt.integer(q.asked),
          sub: m.flow1.askedSub(q.answered, flowUsers),
          accent: '',
          help: {heading: m.flow1.asked, body: m.flow1.rateHelp}
        },
        {
          label: m.flow1.resolved,
          valueText: pct(rate(q.resolved)),
          valueTone: 'success',
          sub: m.flow1.resolvedSub,
          accent: 'success',
          help: {heading: m.flow1.resolved, body: m.flow1.rateHelp}
        },
        {
          label: m.flow1.createCase,
          valueText: pct(rate(q.createCase)),
          valueTone: 'warning',
          sub: m.flow1.createCaseSub,
          accent: 'warning',
          help: {heading: m.flow1.createCase, body: m.flow1.rateHelp}
        },
        {
          label: m.flow1.notResolved,
          valueText: pct(rate(q.notResolved)),
          sub: m.flow1.notResolvedSub,
          accent: '',
          help: {heading: m.flow1.notResolved, body: m.flow1.rateHelp}
        },
        {
          label: m.flow1.noAction,
          valueText: pct(rate(q.noAction)),
          sub: m.flow1.noActionSub(m.fmt.integer(o.typedInstead)),
          accent: '',
          help: {heading: m.flow1.noAction, body: m.flow1.rateHelp}
        }
      ]
    },
    sources: {
      state,
      heading: m.sources.heading,
      description: m.sources.description,
      legend: 'inline',
      barSize: 'md',
      segments: o.sources.map((source, index) => ({
        label: m.sources.names[source.id],
        value: source.questions,
        color: source.id === 'none' ? 'var(--color-border-default)' : `var(--dbp-series-${index + 1})`
      })),
      table: {
        caption: m.sources.tableCaption,
        columns: [
          {key: 'name', label: m.sources.columns.source, type: 'text', rowHeader: true},
          {key: 'q', label: m.sources.columns.questions, type: 'number', format: 'integer', align: 'end'},
          {key: 'share', label: m.sources.columns.share, type: 'text', align: 'end'},
          {key: 'res', label: m.sources.columns.resolved, type: 'text', align: 'end', badgeKey: 'resTag', badgeMap: {best: {tone: 'success', label: m.sources.best}}},
          {key: 'cc', label: m.sources.columns.createCase, type: 'text', align: 'end', badgeKey: 'ccTag', badgeMap: {top: {tone: 'warning', label: m.sources.top}}},
          {key: 'nr', label: m.sources.columns.notResolved, type: 'text', align: 'end'},
          {key: 'na', label: m.sources.columns.noAction, type: 'text', align: 'end'}
        ],
        rows: sourceRows
      },
      note: m.sources.note
    },
    flow2: {
      // The topic panel carries the empty view, so the topics stay shown when the data is empty.
      state: r ? 'ready' : state,
      heading: m.flow2.heading,
      topics: TOPIC_ORDER.map((id, index) => ({
        id,
        eyebrow: m.flow2.topicNumber(index + 1),
        label: m.flow2.topics[id],
        count: o.topics[id],
        unit: m.flow2.unit
      })),
      panels: topicPanels(r, m)
    }
  };
}

function agentsSection(r, state, m) {
  const toolbarOptions = (options) => Object.entries(options).map(([value, label]) => ({value, label}));
  return {
    state,
    heading: m.agents.heading,
    description: r ? m.agents.description(r.agents.distinct) : '',
    toolbar: {
      search: {label: m.agents.search, placeholder: m.agents.search, value: ''},
      selects: [
        {name: 'execution', label: m.agents.show, value: 'all', options: toolbarOptions(m.agents.showOptions)},
        {name: 'sort', label: m.agents.sort, value: 'runs', options: toolbarOptions(m.agents.sortOptions)}
      ]
    },
    columns: [
      {key: 'name', label: m.agents.columns.name, type: 'text', rowHeader: true},
      {key: 'conv', label: m.agents.columns.conv, type: 'number', format: 'integer', align: 'end'},
      {key: 'runs', label: m.agents.columns.runs, type: 'number', format: 'integer', align: 'end'},
      {key: 'done', label: m.agents.columns.done, type: 'number', format: 'integer', align: 'end'},
      {key: 'failed', label: m.agents.columns.failed, type: 'number', format: 'integer', align: 'end'},
      {key: 'median', label: m.agents.columns.median, type: 'number', format: 'duration', align: 'end'}
    ],
    rows: r ? r.agents.rows.map((row) => ({...row})) : [],
    footer: r?.agents.footer ? {name: m.agents.total, ...r.agents.footer} : null
  };
}

function toolsSection(r, state, m) {
  const rows = r ? r.tools.rows : [];
  const rateText = (row) => m.fmt.percent(row.count > 0 ? row.errors / row.count : 0, 1);
  const badgeMap = {};
  for (const row of rows) {
    const text = rateText(row);
    badgeMap[text] = {tone: rateTone(row.count > 0 ? row.errors / row.count : 0), label: text};
  }
  return {
    state,
    notice:
      r && rows.length > 0
        ? {
            type: 'info',
            title: m.tools.noticeTitle(r.tools.executions),
            message: m.tools.noticeBody(m.fmt.integer(r.tools.shared))
          }
        : null,
    heading: m.tools.heading,
    toolbar: {search: {label: m.tools.search, placeholder: m.tools.searchPlaceholder, value: ''}},
    columns: [
      {key: 'name', label: m.tools.columns.name, type: 'text', rowHeader: true},
      {key: 'count', label: m.tools.columns.count, type: 'number', format: 'integer', align: 'end'},
      {key: 'errors', label: m.tools.columns.errors, type: 'number', format: 'integer', align: 'end'},
      {key: 'rate', label: m.tools.columns.rate, type: 'badge', badgeMap, align: 'end'},
      {key: 'avg', label: m.tools.columns.avg, type: 'number', format: 'duration', align: 'end'},
      {key: 'p95', label: m.tools.columns.p95, type: 'number', format: 'duration', align: 'end'},
      {key: 'err', label: m.tools.columns.err, type: 'text', truncate: 240}
    ],
    rows: rows.map((row) => ({
      id: row.id,
      name: row.name,
      count: row.count,
      errors: row.errors,
      rate: rateText(row),
      avg: row.avg,
      p95: row.p95,
      err: row.err ?? ''
    }))
  };
}

/**
 * Builds the analytics-template data.
 * @param {object|null} result the service result, or null before the first load or after a failed one
 * @param {{tab: string, range: string, users: string}} state URL state
 * @param {ReturnType<typeof import('./messages.js').messages>} m translated strings and formatters
 * @param {{basePath: string, error?: boolean}} context
 */
export function toAnalyticsData(result, state, m, {basePath = '', error = false} = {}) {
  // Sections show the loading or error view only when there is nothing to show yet;
  // a reload keeps the previous data on screen.
  const sectionState = result ? (result.empty ? 'empty' : 'ready') : error ? 'error' : 'loading';
  const range = rangeFromParam(state.range);
  const overview = overviewData(result, sectionState, m);
  const tabCount = (rows) => (result ? rows.length : undefined);
  const agents = agentsSection(result, sectionState, m);
  const tools = toolsSection(result, sectionState, m);
  return {
    activeTab: state.tab,
    header: {
      breadcrumbs: [
        {label: m.breadcrumbs.overview, href: `${basePath}/overview`},
        {label: m.breadcrumbs.insights},
        {label: m.breadcrumbs.analytics}
      ],
      heading: m.heading,
      lead: m.lead,
      caption: m.dataThrough(m.fmt.dateTime(MOCK_NOW)),
      badges: result
        ? [{tone: 'warning', label: m.dataQuality(result.overview.notices), href: `${basePath}/logs`}]
        : []
    },
    filters: {
      range,
      presets: rangePresets(m.presets, MOCK_NOW),
      selects: [
        {
          id: USERS_SELECT_ID,
          label: m.users.label,
          value: state.users,
          options: USERS.map((value) => ({value, label: m.users[value]}))
        }
      ],
      compare: null,
      refreshLabel: m.refresh,
      appliedCount: state.users === 'all' ? 0 : 1,
      periodText: m.period(range.start, nextDay(range.end))
    },
    tabs: [
      {id: 'overview', label: m.tabs.overview},
      {id: 'agents', label: m.tabs.agents, count: tabCount(agents.rows)},
      {id: 'tools', label: m.tabs.tools, count: tabCount(tools.rows)},
      {id: 'conversations', label: m.tabs.conversations},
      {id: 'quality', label: m.tabs.quality}
    ],
    overview,
    agents,
    tools,
    conversations: {
      heading: m.placeholders.conversationsHeading,
      body: m.placeholders.conversationsBody,
      cta: {label: m.placeholders.conversationsCta, href: `${basePath}/records`}
    },
    quality: {
      heading: m.placeholders.qualityHeading,
      body: m.placeholders.qualityBody,
      cta: {label: m.placeholders.qualityCta, href: `${basePath}/admin`}
    }
  };
}
