import {i18n} from '@servicenow/aiux/aiux-services';
import {formatValue} from '../../../components/shared/format.js';

const UTC = {timeZone: 'UTC'};

// Every translatable string of the Record detail page. Counts and durations go
// through formatValue; plurals are two complete messages chosen by count.
export function messages() {
  return {
    // Page title and document title.
    title: i18n.getMessage('Conversation'),
    explore: i18n.getMessage('Explore'),
    records: i18n.getMessage('Records'),
    details: i18n.getMessage('Conversation details'),
    backToResults: i18n.getMessage('Back to results'),
    loadError: i18n.getMessage('Could not load this conversation.'),
    // Heading of the load-error state, in the summary's place (the h1), with its message and Retry.
    loadErrorTitle: i18n.getMessage('Conversation could not be loaded'),
    // Shown in place of the record when no conversation has the id in the URL.
    notFound: (id) => i18n.getMessage('No conversation has the ID {0}.', [id]),
    // Shown above the tabs when the ID lookup finds nothing; the page stays on the current record.
    lookupNotFound: (id) => i18n.getMessage('No conversation matches {0}. Check the ID and try again.', [id]),
    // Warning above the tabs when tool calls failed: the failing tool's label and reason. Two messages by count.
    toolFailedOne: (label, reason) =>
      i18n.getMessage('1 tool execution failed ({0}, {1}). The failed path is highlighted in the tree and graph.', [
        label,
        reason
      ]),
    toolFailedMany: (count, label, reason) =>
      i18n.getMessage(
        '{0} tool executions failed, first {1} ({2}). The failed path is highlighted in the tree and graph.',
        [formatValue(count, 'integer'), label, reason]
      ),
    copyLabel: i18n.getMessage('conversation sys_id'),
    // Record header: state, type, device and topic chips.
    stateChip: (label) => i18n.getMessage('State: {0}', [label]),
    typeChip: (value) => i18n.getMessage('Type: {0}', [value]),
    deviceChip: (value) => i18n.getMessage('Device: {0}', [value]),
    topicChip: (value) => i18n.getMessage('Topic: {0}', [value]),
    stateLabels: {
      open: i18n.getMessage('Open'),
      completed: i18n.getMessage('Completed'),
      faulted: i18n.getMessage('Faulted')
    },
    // Header meta line: the user, then the start and end of the conversation (UTC).
    meta: (user, startIso, endIso) =>
      i18n.getMessage('{0} · {1} – {2}', [
        user,
        formatValue(startIso, 'datetime-year', UTC),
        formatValue(endIso, 'time', UTC)
      ]),
    stats: {
      messages: i18n.getMessage('Messages'),
      agentRuns: i18n.getMessage('Agent runs'),
      steps: i18n.getMessage('Steps'),
      generations: i18n.getMessage('Generations'),
      toolExecutions: i18n.getMessage('Tool executions'),
      duration: i18n.getMessage('Duration')
    },
    // Message count with the user's share; both numbers are formatted.
    messageCount: (total, user) =>
      i18n.getMessage('{0} ({1} user)', [formatValue(total, 'integer'), formatValue(user, 'integer')]),
    toolsNoError: (count) => i18n.getMessage('{0}', [formatValue(count, 'integer')]),
    toolsOneError: (count) =>
      i18n.getMessage('{0} · {1} error', [formatValue(count, 'integer'), formatValue(1, 'integer')]),
    toolsManyErrors: (count, errors) =>
      i18n.getMessage('{0} · {1} errors', [formatValue(count, 'integer'), formatValue(errors, 'integer')]),
    duration: (ms) => formatValue(ms, 'duration'),
    // Turn card: the clock time of the turn, in UTC.
    clock: (iso) => formatValue(iso, 'time', UTC),
    // Turn card: step count and the summed duration of its steps. Two messages by count.
    stepsOne: (ms) => i18n.getMessage('1 step · {0}', [formatValue(ms, 'duration')]),
    stepsMany: (count, ms) => i18n.getMessage('{0} steps · {1}', [formatValue(count, 'integer'), formatValue(ms, 'duration')]),
    // Trace view filter labels and the turn options.
    turnsAll: i18n.getMessage('All turns'),
    turnN: (n) => i18n.getMessage('Turn {0}', [formatValue(n, 'integer')]),
    outsideTurns: i18n.getMessage('Outside turns'),
    // Node inspector.
    nodeTypes: {
      PLAN: i18n.getMessage('Plan'),
      RUN: i18n.getMessage('Run'),
      STEP: i18n.getMessage('Step'),
      TOOL: i18n.getMessage('Tool execution'),
      GROUP: i18n.getMessage('Group'),
      LLM: i18n.getMessage('Generation')
    },
    notRecorded: i18n.getMessage('not recorded'),
    startedAt: (offsetMs, iso) =>
      i18n.getMessage('+{0} ({1})', [formatValue(offsetMs, 'duration'), formatValue(iso, 'datetime', UTC)]),
    recordedRange: (startMs, endMs) =>
      endMs === null
        ? i18n.getMessage('+{0} → —', [formatValue(startMs, 'duration')])
        : i18n.getMessage('+{0} → +{1}', [formatValue(startMs, 'duration'), formatValue(endMs, 'duration')]),
    outcome: (label) => i18n.getMessage('Outcome: {0}', [label]),
    outcomeFailed: i18n.getMessage('Failed'),
    outcomeCompleted: i18n.getMessage('Completed'),
    metricNotScored: (name) => i18n.getMessage('{0}: not scored', [name]),
    relevance: i18n.getMessage('Relevance'),
    groundedness: i18n.getMessage('Groundedness'),
    request: i18n.getMessage('Request'),
    userLinked: i18n.getMessage('User · linked message'),
    output: i18n.getMessage('Output'),
    noOutput: i18n.getMessage('No output payload (the call timed out).'),
    assistantLinked: i18n.getMessage('Assistant · linked reply'),
    tokens: (input, output) =>
      i18n.getMessage('{0} → {1} tokens', [formatValue(input, 'integer'), formatValue(output, 'integer')]),
    cost: (usd) => i18n.getMessage('≈ {0}', [formatValue(usd, 'currency')]),
    // The trace caption: recorded nodes and the estimated generation cost.
    // Two complete messages by count: a count of 1 reads as a singular.
    traceCaption: (nodes, usd) =>
      nodes === 1
        ? i18n.getMessage('1 recorded node · est. {0} generation cost (not billed)', [formatValue(usd, 'currency')])
        : i18n.getMessage('{0} recorded nodes · est. {1} generation cost (not billed)', [
            formatValue(nodes, 'integer'),
            formatValue(usd, 'currency')
          ]),
    // Human score section.
    scoreTitle: i18n.getMessage('Human score · rubric v1'),
    scoreLabel: i18n.getMessage('Assessment'),
    notScored: i18n.getMessage('Not scored'),
    scoreHelpful: i18n.getMessage('Helpful'),
    scoreNeedsWork: i18n.getMessage('Needs work'),
    scoreIncorrect: i18n.getMessage('Incorrect'),
    // Section states for a record that is not loaded.
    summaryEmpty: i18n.getMessage('No record to show.'),
    // Heading of the not-found state, in place of the generic empty heading.
    notFoundTitle: i18n.getMessage('Conversation not found'),
    // Score form: the page's answer to a save, shown under the form.
    scoreSaved: i18n.getMessage('Score saved.'),
    scoreSaveError: i18n.getMessage('Could not save the score. Try again.')
  };
}
