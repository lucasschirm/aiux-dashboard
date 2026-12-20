import {attr, json} from '@playbook/story';
import './label-value-list.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-label-value-list';

const list = (a) =>
  `<${TAG} items="${json(a.items)}" layout="${attr(a.layout)}" columns="${attr(a.columns)}"></${TAG}>`;

const FACTS = [
  {label: 'Record', value: 'INC0012345', mono: true},
  {label: 'Opened', value: '2026-12-14T09:30:00Z', format: 'datetime'},
  {label: 'Priority', value: 'High', tone: 'warning'},
  {label: 'Assigned to', value: 'Priya Raman'},
  {label: 'Reassignments', value: 3, format: 'integer'},
  {label: 'Time open', value: 273600000, format: 'duration'}
];

const base = {items: FACTS, layout: 'grid', columns: 6};

export default {
  title: 'Components/Molecules/Label Value List',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: base,
  render: list
};

export const Grid = {};

export const Stack = {args: {layout: 'stack', columns: 1}};

export const Inline = {args: {layout: 'inline', items: FACTS.slice(0, 4)}};

export const Empty = {args: {items: []}};

export const LongText = {
  args: {
    items: [
      {
        label: 'Configuration item with a very long descriptive name used by the integration team',
        value: 'Supercalifragilisticexpialidocious-identifier-without-spaces-for-wrap-testing',
        mono: true
      },
      {label: 'Owner', value: 'Platform reliability and observability engineering, EMEA shift two'}
    ],
    layout: 'grid',
    columns: 2
  }
};
