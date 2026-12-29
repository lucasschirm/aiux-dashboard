import {attr, json} from '@playbook/story';
import './combobox.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-combobox';

const combobox = ({label, options, value, minChars, placeholder, noMatchText}) =>
  `<${TAG} label="${attr(label)}" options="${json(options)}" value="${attr(value)}" min-chars="${attr(minChars)}" placeholder="${attr(placeholder)}" no-match-text="${attr(noMatchText)}"></${TAG}>`;

const USERS = [
  {value: 'u1', label: 'OneCX User018', description: 'onecx.user018', avatar: true},
  {value: 'u2', label: 'Maya Chen', description: 'mchen', avatar: true},
  {value: 'u3', label: 'Omar Haddad', description: 'ohaddad', avatar: true},
  {value: 'u4', label: 'Priya Raman', description: 'praman', avatar: true}
];

// Types into the input so the listbox opens with no matching option.
const typeQuery = (text) => async ({canvasElement}) => {
  const host = canvasElement.querySelector(TAG);
  await host.updateComplete;
  const input = host.renderRoot.querySelector('input');
  input.focus();
  input.value = text;
  input.dispatchEvent(new Event('input', {bubbles: true}));
  await host.updateComplete;
};

export default {
  title: 'Components/Molecules/Combobox',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    label: 'Preview as user',
    options: USERS,
    value: '',
    minChars: 2,
    placeholder: 'Search for a user…',
    noMatchText: ''
  },
  render: combobox
};

export const Default = {};

export const WithValue = {args: {value: 'u2'}};

export const NoMatch = {play: typeQuery('zzz')};

// Types "ma" so the listbox opens with avatar options, for screenshots.
export const Open = {play: typeQuery('ma')};

// Entered with a user selected: every user is listed, with the current one checked.
export const OpenOnSelection = {
  args: {value: 'u2'},
  play: async ({canvasElement}) => {
    const host = canvasElement.querySelector(TAG);
    await host.updateComplete;
    const input = host.renderRoot.querySelector('input');
    input.focus();
    input.click();
    await host.updateComplete;
  }
};

export const Empty = {args: {options: [], placeholder: 'Search…'}};

export const LongText = {
  args: {
    label: 'Preview as user with access to every regional instance and delegated workspace',
    value: 'u9',
    options: [
      {
        value: 'u9',
        label: 'Alexandra Konstantinopoulou-Richardson from the regional operations team',
        description: 'akonstantinopoulou-richardson.regional.operations',
        avatar: true
      }
    ]
  }
};
