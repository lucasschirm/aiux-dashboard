import {attr} from '@playbook/story';
import './icon-button.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-icon-button';

// Boolean attributes are presence-only: omit a false value. Null states (no aria-pressed or aria-expanded) are the omitted default.
const button = ({icon, label, variant, size, showLabel, href, disabled, pressed, expanded, haspopup}) =>
  `<${TAG} icon="${attr(icon)}" label="${attr(label)}" variant="${attr(variant)}" size="${attr(size)}"${showLabel ? ' show-label' : ''} href="${attr(href)}"${disabled ? ' disabled' : ''}${pressed ? ' pressed' : ''}${expanded ? ' expanded' : ''} haspopup="${attr(haspopup)}"></${TAG}>`;

export default {
  title: 'Components/Atoms/Icon Button',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    icon: 'plus',
    label: 'Add filter',
    variant: 'ghost',
    size: 'sm',
    showLabel: true,
    href: '',
    disabled: false,
    pressed: null,
    expanded: null,
    haspopup: ''
  },
  render: button
};

export const Default = {args: {variant: 'soft'}};

export const States = {args: {icon: 'bookmark', label: 'Bookmarked', pressed: true, variant: 'soft'}};

export const Disabled = {args: {icon: 'trash', label: 'Delete', disabled: true, variant: 'error'}};

export const Expanded = {
  args: {icon: 'ellipsis-h', label: 'More actions', expanded: true, haspopup: 'menu'}
};

// Destructive row action: a ghost button in the error colour, with visible text so the smoke test sees it.
export const GhostError = {args: {icon: 'trash', label: 'Delete', variant: 'ghost-error'}};

export const Sizes = {args: {icon: 'refresh', label: 'Refresh', size: 'xs'}};

export const Medium = {args: {icon: 'refresh', label: 'Refresh', size: 'md', variant: 'primary'}};

export const LongText = {
  args: {
    icon: 'download',
    label: 'Export the last thirty days of preview records with every column and filter applied',
    variant: 'default'
  }
};
