import {i18n} from '@servicenow/aiux/aiux-services';

// Every translatable string of the Feed page. Data (user names, card titles,
// sources) stays in the mock. Strings with values use placeholders, never concatenation.
export function messages() {
  return {
    title: i18n.getMessage('Feed'),
    eyebrow: i18n.getMessage('Workspace'),
    heading: i18n.getMessage('Feed'),
    lead: i18n.getMessage('Personalized tasks and updates, ranked around what matters most.'),
    intentActiveLabel: i18n.getMessage('✓ Intent API'),
    intentActiveTip: i18n.getMessage('Intent matching is active'),
    intentUnavailableLabel: i18n.getMessage('× Intent API'),
    intentUnavailableTip: i18n.getMessage('Personalization service unavailable'),
    // Shown when the URL names a user that is not in the directory; the feed is then the own feed.
    previewUnknownTitle: i18n.getMessage('User not found'),
    // {0} is the user value from the URL.
    previewUnknownMessage: (user) => i18n.getMessage('No user matches {0}. Showing your own feed.', [user]),
    // Shown while a user is previewed: the personalization service has no match for them.
    intentNoticeTitle: i18n.getMessage('Intent matching is off'),
    intentNoticeMessage: i18n.getMessage(
      'The personalization service is unavailable right now. Cards are still ranked, without intent matching.'
    ),
    intentNote: i18n.getMessage('Intent sub-score comes from your intent hierarchy (neutral match = 5).'),
    intentFallbackNote: i18n.getMessage(
      'No intent hierarchy matched for this user, so the fallback intent sub-score (5) was used.'
    ),
    viewFeed: i18n.getMessage('View feed'),
    // {0} is the activity classification, such as light.
    rankingSummary: (activity) =>
      i18n.getMessage(
        'These signals explain the current feed. Open any card to see its own score breakdown. Activity classification: {0} day.',
        [activity]
      ),
    rankingTags: () => [
      {label: i18n.getMessage('Importance ×5'), tone: 'primary'},
      {label: i18n.getMessage('Intent ×2'), tone: 'info'},
      {label: i18n.getMessage('Time sensitivity ×3'), tone: 'warning'},
      {label: i18n.getMessage('Fatigue penalty'), tone: 'error'},
      {label: i18n.getMessage('Strategic boost'), tone: 'success'}
    ],
    guideSteps: () => [
      {n: 1, title: i18n.getMessage('3 signals'), description: i18n.getMessage('Importance × 5, user intent × 2, time sensitivity × 3')},
      {n: 2, title: i18n.getMessage('Core score'), description: i18n.getMessage('Sum of the weighted signals, 0–100')},
      {n: 3, title: i18n.getMessage('Adjustments'), description: i18n.getMessage('Minus the fatigue penalty, plus the strategic boost')},
      {n: 4, title: i18n.getMessage('Final score'), description: i18n.getMessage('Bounded 0–100')},
      {n: 5, title: i18n.getMessage('Cards'), description: i18n.getMessage('All candidates, ranked by final score')}
    ],
    // {0} is the priority code (P1 to P5) and {1} its importance value.
    priorityLabel: (value, importance) => i18n.getMessage('{0} (importance {1})', [value, String(importance)])
  };
}
