import {attr, json} from '@playbook/story';
import './segmented-control.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-segmented-control';

const control = ({label, options, value, look, size, iconOnly, stretch}) =>
  `<${TAG} label="${attr(label)}" options="${json(options)}" value="${attr(value)}" look="${attr(look)}" size="${attr(size)}"${iconOnly ? ' icon-only' : ''}${stretch ? ' stretch' : ''}></${TAG}>`;

const DENSITY = [
  {value: 'comfy', label: 'Comfy'},
  {value: 'normal', label: 'Normal'},
  {value: 'cozy', label: 'Cozy'}
];

export default {
  title: 'Components/Molecules/Segmented Control',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {label: 'Density', options: DENSITY, value: 'comfy', look: 'box', size: 'sm', iconOnly: false},
  render: control
};

export const Default = {};

export const Stretch = {args: {label: 'Density', options: DENSITY, value: 'cozy', look: 'box', stretch: true}};

export const Box = {args: {label: 'Density', options: DENSITY, value: 'normal', look: 'box'}};

export const Join = {
  args: {
    label: 'Feed presentation',
    value: 'cards',
    look: 'join',
    options: [
      {value: 'cards', label: 'Cards', icon: 'grid'},
      {value: 'table', label: 'Table', icon: 'table'}
    ]
  }
};

export const IconOnly = {
  args: {
    label: 'Presentation',
    value: 'table',
    look: 'join',
    iconOnly: true,
    options: [
      {value: 'cards', label: 'Cards', icon: 'grid'},
      {value: 'table', label: 'Table', icon: 'table'},
      {value: 'list', label: 'List', icon: 'list'}
    ]
  }
};

export const WithCounts = {
  args: {
    label: 'Data source',
    value: 'agents',
    look: 'box',
    options: [
      {value: 'agents', label: 'Agents', count: 12480},
      {value: 'tools', label: 'Tools', count: 3210},
      {value: 'errors', label: 'Errors', count: 0}
    ]
  }
};

export const LongText = {
  args: {
    label: 'Time window for the conversation volume chart',
    value: 'month',
    look: 'box',
    options: [
      {value: 'day', label: 'Last twenty-four hours'},
      {value: 'week', label: 'Last seven calendar days'},
      {value: 'month', label: 'Last thirty calendar days'}
    ]
  }
};
