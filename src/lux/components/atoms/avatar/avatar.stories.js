import {attr} from '@playbook/story';
import './avatar.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-avatar';

const avatar = ({name, size, src, label}) =>
  `<${TAG} name="${attr(name)}" size="${attr(size)}" src="${attr(src)}" label="${attr(label)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Avatar',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {name: 'OneCX User018', size: 'md', src: '', label: ''},
  render: avatar
};

export const Default = {};

export const Small = {args: {size: 'sm', name: 'Ada Lovelace'}};

export const Large = {args: {size: 'lg', name: 'Ada Lovelace'}};

export const LongText = {args: {name: 'Maria Alejandra Fernández-Montgomery de la Cruz'}};
