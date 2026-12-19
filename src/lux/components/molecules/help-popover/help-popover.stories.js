import {attr} from '@playbook/story';
import './help-popover.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-help-popover';

const popover = ({open, showLabel, heading, body, linkLabel, href, triggerLabel, size}) =>
  `<${TAG}${open ? ' open' : ''}${showLabel ? ' show-label' : ''} heading="${attr(heading)}" body="${attr(body)}" link-label="${attr(linkLabel)}" href="${attr(href)}" trigger-label="${attr(triggerLabel)}" size="${attr(size)}"></${TAG}>`;

export default {
  title: 'Components/Molecules/Help Popover',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    open: false,
    showLabel: false,
    heading: 'Resolved rate',
    body: 'Resolved clicks divided by answered questions. Conversations without an answer are excluded.',
    linkLabel: 'Open the glossary',
    href: '#glossary',
    triggerLabel: 'How is resolved rate calculated?',
    size: 'xs'
  },
  render: popover
};

export const Default = {};

export const Small = {
  args: {
    size: 'sm',
    heading: 'Median response time',
    body: 'Median time from question to first answer across all conversations in the selected period.',
    linkLabel: '',
    href: '',
    triggerLabel: 'How is median response time calculated?'
  }
};

export const LongText = {
  args: {
    heading: 'How the weighted engagement score for each widget is calculated across all active sources',
    body: 'Each source contributes its normalised score, weighted by the boost tier of the widget, then the sum is divided by the number of sources that answered in the last thirty days, excluding sources in test traffic and sources with fewer than one hundred events.',
    linkLabel: 'Read the full scoring methodology in the admin guide',
    triggerLabel: 'How the weighted engagement score is calculated for this widget'
  }
};

// Renders the popover opened, so screenshots and axe runs see the panel.
// A closed trigger with a visible label (the native labelled trigger).
export const WithLabel = {args: {showLabel: true, triggerLabel: 'Help'}};

// The label is visible text: an opened popover's content moves out of the component, so the
// trigger's visible text is what the smoke test sees.
export const Open = {args: {open: true, showLabel: true, triggerLabel: 'Help'}};
