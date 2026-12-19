import {attr} from '@playbook/story';
import './overlay-panel.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';

// Test fixture: a slotted custom element whose two inputs live in its shadow root,
// so the focus trap must descend into it.
const PROBE = 'x-2350307-dashboar-dashboard-boilerplate-focus-probe';
if (!customElements.get(PROBE)) {
  customElements.define(
    PROBE,
    class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({mode: 'open'}).innerHTML =
          '<input type="text" aria-label="Probe one"><input type="text" aria-label="Probe two">';
      }
    }
  );
}

const escape = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// `extra` and `footer` are static markup written in this file, slotted directly so
// the packaged slot styles apply. `content` is escaped text wrapped in a paragraph.
const panel = ({open, placement, heading, description, closeLabel, content, bodyHtml, extra, footer}) =>
  `<${TAG}${open ? ' open' : ''} placement="${attr(placement)}" heading="${attr(heading)}" description="${attr(description)}" close-label="${attr(closeLabel)}">` +
  (bodyHtml || `<p>${escape(content)}</p>`) +
  (extra || '') +
  (footer || '') +
  `</${TAG}>`;

const CONTENT =
  'The widget uses the last thirty days of resolved conversations. Changes take effect after the next refresh.';

const FOOTER =
  '<button slot="footer" type="button" class="aiux-btn aiux-btn-sm">Cancel</button><button slot="footer" type="button" class="aiux-btn aiux-btn-sm aiux-btn-primary">Save</button>';

// A link in the footer: the page supplies the link and the panel styles it like the buttons.
const FOOTER_LINK =
  '<button slot="footer" type="button" class="aiux-btn aiux-btn-sm">Close</button><a slot="footer" class="aiux-btn aiux-btn-sm aiux-btn-primary" href="admin">Edit widget in Admin</a>';

const EXTRA = '<button slot="header-extra" type="button" class="aiux-btn aiux-btn-sm">Edit</button>';

const LONG_BODY = Array.from(
  {length: 14},
  (_, i) => `<p>Paragraph ${i + 1}: the widget uses the last thirty days of resolved conversations and this sentence makes the body taller than the panel.</p>`
).join('');

const base = {
  open: true,
  placement: 'auto',
  heading: 'Widget detail',
  description: 'Leaderboard widget · boost tier 2',
  closeLabel: '',
  content: CONTENT,
  bodyHtml: '',
  extra: '',
  footer: ''
};

export default {
  title: 'Components/Molecules/Overlay Panel',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: base,
  render: panel
};

export const Default = {};

export const Drawer = {args: {placement: 'end'}};

export const Sheet = {args: {placement: 'bottom', heading: 'Filters', description: ''}};

export const Center = {args: {placement: 'center', heading: 'Delete this widget?', description: ''}};

export const WithFooter = {args: {placement: 'end', footer: FOOTER}};

export const WithFooterLink = {args: {placement: 'end', heading: 'Widget detail', description: '', footer: FOOTER_LINK}};

export const WithHeaderExtra = {args: {placement: 'end', extra: EXTRA}};

export const ScrollingBody = {
  args: {placement: 'end', heading: 'Activity log', description: '', bodyHtml: LONG_BODY, footer: FOOTER}
};

export const LongText = {
  args: {
    heading: 'Engagement score for every tracked source',
    description: 'Refreshed on the last day of the month',
    content: 'A long explanation that has to wrap cleanly inside a narrow sheet without pushing the close button out of view.',
    placement: 'bottom'
  }
};

const FOCUSABLE_BODY =
  `<${PROBE}></${PROBE}><div><button type="button">Alpha</button><button type="button">Beta</button></div><div tabindex="0"><button type="button">Gamma</button></div>`;

export const WithFocusableContent = {
  args: {placement: 'end', heading: 'Mixed controls', description: '', bodyHtml: FOCUSABLE_BODY, footer: FOOTER}
};

export const Empty = {args: {heading: 'Widget detail', description: '', content: ''}};
