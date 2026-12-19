import {attr} from '@playbook/story';
import './progress-meter.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-progress-meter';

// The target attribute is omitted entirely when unset, so the tick is absent.
const meter = ({value, max, target, tone, size, label, valueText, caption}) =>
  `<${TAG} value="${attr(value)}" max="${attr(max)}"${target === undefined || target === null ? '' : ` target="${attr(target)}"`} tone="${attr(tone)}" size="${attr(size)}" label="${attr(label)}" value-text="${attr(valueText)}" caption="${attr(caption)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Progress Meter',
  parameters: {aiux: {mocks: []}},
  args: {
    value: 34,
    max: 100,
    tone: 'primary',
    size: 'md',
    label: 'Resolved rate',
    valueText: '34 percent',
    caption: 'Resolved 34% of tickets'
  },
  render: meter
};

export const Default = {};

export const WithTarget = {
  args: {
    value: 34,
    target: 40,
    tone: 'warning',
    valueText: '34 percent, target 40 percent',
    caption: '6 points below the target of 40%'
  }
};

export const Small = {
  args: {size: 'sm', value: 60, label: 'Storage used', valueText: '60 percent', caption: 'Used 60% of quota'}
};

export const EdgeValues = {
  args: {value: 150, max: 100, target: 0, label: 'Over quota', valueText: '', caption: 'Value above the maximum'}
};

export const LongText = {
  args: {
    label: 'Share of incidents resolved within the agreed service window for priority one customers',
    valueText: '',
    caption: 'Resolved inside the window, priority one, trailing twelve months'
  }
};
