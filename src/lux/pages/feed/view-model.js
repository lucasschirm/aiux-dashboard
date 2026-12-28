// Maps the feed service result and the URL state to the feed-template `data`.
// Pure: no AIUX or lit imports, so node:test loads it. Strings come from the
// messages object; the page passes `messages()`.

/**
 * @param {object|null} result The service result, or null before the first load or after a failed load.
 * @param {{user?: string}} state The URL state.
 * @param {object} messages The page's messages (see messages.js).
 * @param {{loading?: boolean, error?: boolean}} [options] `loading` marks the preview as pending, and before the first result also the states; `error` fails the feed.
 * @returns {object} The feed-template `data`.
 */
export function toFeedData(result, state, messages, {loading = false, error = false} = {}) {
  const data = result && typeof result === 'object' ? result : null;
  const requested = typeof state?.user === 'string' ? state.user : '';
  // Until a result arrives, the URL names the preview, so a failed first load still shows it.
  const previewUser = data ? (data.preview?.user ?? null) : requested || null;
  const previewing = previewUser !== null;
  const intentAvailable = data ? data.intent?.available !== false : !previewing;

  const recentState = data ? 'ready' : error ? 'error' : loading ? 'loading' : 'empty';
  const feedState = error ? 'error' : data ? 'ready' : loading ? 'loading' : 'empty';
  const items = (data?.feed?.items ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    type: item.type,
    priority: item.priority,
    ref: item.ref,
    isNew: item.isNew,
    description: item.description,
    source: item.source,
    due: item.due ?? '',
    rank: item.rank,
    intentNote: intentAvailable ? messages.intentNote : messages.intentFallbackNote,
    scores: {...item.scores}
  }));

  return {
    page: {eyebrow: messages.eyebrow, heading: messages.heading, lead: messages.lead},
    preview: {user: previewUser, pending: loading},
    // A name in the URL that matches no user: the template shows the own feed and says why.
    previewNotice:
      data?.preview?.unknown === true
        ? {title: messages.previewUnknownTitle, message: messages.previewUnknownMessage(requested)}
        : null,
    directory: (data?.directory ?? []).map(({value, label, description}) => ({value, label, description})),
    recentUsers: {
      state: recentState,
      items: (data?.recentUsers ?? []).map((user) => ({
        value: user.value,
        name: user.name,
        email: user.email,
        lastSeen: user.lastSeen,
        actionLabel: messages.viewFeed
      }))
    },
    intent: {
      available: intentAvailable,
      activeLabel: messages.intentActiveLabel,
      activeTip: messages.intentActiveTip,
      unavailableLabel: messages.intentUnavailableLabel,
      unavailableTip: messages.intentUnavailableTip,
      notice: {title: messages.intentNoticeTitle, message: messages.intentNoticeMessage}
    },
    feed: {state: feedState, items: feedState === 'ready' ? items : []},
    ranking: {
      summary: messages.rankingSummary(data?.ranking?.activity ?? 'light'),
      tags: messages.rankingTags()
    },
    guide: {
      steps: messages.guideSteps(),
      simulator: data?.guide?.simulator ? simulatorView(data.guide.simulator, messages) : null
    }
  };
}

function simulatorView(simulator, messages) {
  return {
    priorities: simulator.priorities.map((priority) => ({
      value: priority.value,
      label: messages.priorityLabel(priority.value, priority.importance),
      importance: priority.importance
    })),
    priority: simulator.priority,
    days: simulator.days,
    exposures: simulator.exposures,
    maxDays: simulator.maxDays,
    maxExposures: simulator.maxExposures
  };
}
