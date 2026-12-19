import {attr, json} from '@playbook/story';
import './widget-detail.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import {WIDGET_DETAIL, WIDGET_NEVER_SHOWN} from '../../fixtures/editors.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-widget-detail';
const OVERLAY = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';

const detail = ({widget}) => `<${TAG} widget="${json(widget)}"></${TAG}>`;

// Story wiring for the footer slot, run after render: the panel's Close emits the close event
// on the detail, the way a page template would.
async function wireFooter({canvasElement}) {
  const panel = canvasElement.querySelector(OVERLAY);
  const element = panel?.querySelector(TAG);
  if (!element) return;
  panel.querySelector('[data-widget-action="close"]')?.addEventListener('click', () => {
    element.dispatchEvent(new CustomEvent('dbp-widget-detail:close', {bubbles: true, composed: true, detail: {}}));
  });
}

// The detail as the body of an open end drawer. The panel shows the widget name and holds
// Close and the edit link in its footer slot; the detail renders neither.
const drawer = ({widget}) => {
  return (
    `<${OVERLAY} open placement="end" heading="${attr(widget.name)}" description="" close-label="Close widget detail">` +
    `<${TAG} hide-heading external-actions widget="${json(widget)}"></${TAG}>` +
    `<button slot="footer" type="button" class="aiux-btn" data-widget-action="close">Close</button>` +
    `<a slot="footer" class="aiux-btn aiux-btn-primary" href="${attr(widget.editHref)}">Edit widget in Admin</a>` +
    `</${OVERLAY}>`
  );
};

export default {
  title: 'Components/Organisms/Widget Detail',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {widget: WIDGET_DETAIL},
  render: detail
};

export const Default = {};

export const Empty = {
  args: {
    widget: {name: 'Learning credits about to expire', key: 'learning_credits', type: 'Action', source: 'Now Learning', boostTier: '2', lifecycle: [], rankAvgText: '—', rankBins: [], engagement: []}
  }
};

export const LongText = {
  args: {
    widget: {
      ...WIDGET_DETAIL,
      name: 'Learning credits about to expire for every enrolled professional certification programme across all regions',
      source: 'Enterprise learning management system with partner catalogues and external credentials',
      suggestion: {tone: 'warning', text: 'Rewrite the title and call to action so the card explains the deadline in the first line, then review eligibility for every programme.'}
    }
  }
};

export const EdgeValues = {
  args: {
    widget: {
      ...WIDGET_DETAIL,
      lifecycle: [
        {label: 'Huge', value: 1000000},
        {label: 'Zero', value: 0},
        {label: 'Negative', value: -5}
      ],
      rankAvgText: '0.0',
      rankBins: [
        {label: '1', value: 1},
        {label: '2', value: 0}
      ],
      engagement: [{label: 'Single', value: 1}]
    }
  }
};

export const NeverShown = {args: {widget: WIDGET_NEVER_SHOWN}};

// A widget with only a name: no health, key, type, active flag or suggestion.
export const Sparse = {args: {widget: {name: 'Sparse widget', lifecycle: [], rankBins: [], engagement: []}}};

export const InDrawer = {args: {}, render: drawer, play: wireFooter};
