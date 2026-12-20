import {attr, json} from '@playbook/story';
import './entity-form.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import {WIDGET_FIELDS, WIDGET_VALUES} from '../../fixtures/editors.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-entity-form';
const OVERLAY = 'x-2350307-dashboar-dashboard-boilerplate-overlay-panel';

const form = ({fields, values, mode, entity, saving, submitted}) =>
  `<${TAG} fields="${json(fields)}" values="${json(values)}" mode="${attr(mode)}" entity="${attr(entity)}"${saving ? ' saving' : ''}${submitted ? ' submitted' : ''}></${TAG}>`;

// Story wiring for the footer slot, run after render: the panel's Cancel and Save call the
// form's public submit() and cancel(), the way a page template would.
async function wireFooter({canvasElement}) {
  const panel = canvasElement.querySelector(OVERLAY);
  const form = panel?.querySelector(TAG);
  if (!form) return;
  panel.querySelector('[data-entity-action="cancel"]')?.addEventListener('click', () => form.cancel());
  panel.querySelector('[data-entity-action="save"]')?.addEventListener('click', () => form.submit());
}

// The form as the body of an open end drawer. The panel shows the title and holds the actions
// in its footer slot; the form renders neither a title nor a footer.
const drawer = ({fields, values, mode, entity, saving, submitted}) => {
  const title = mode === 'new' ? `New ${entity}` : `Edit ${entity}`;
  return (
    `<${OVERLAY} open placement="end" heading="${attr(title)}" description="" close-label="Close widget editor">` +
    `<${TAG} hide-heading external-actions fields="${json(fields)}" values="${json(values)}" mode="${attr(mode)}" entity="${attr(entity)}"${saving ? ' saving' : ''}${submitted ? ' submitted' : ''}></${TAG}>` +
    `<button slot="footer" type="button" class="aiux-btn" data-entity-action="cancel">Cancel</button>` +
    `<button slot="footer" type="button" class="aiux-btn aiux-btn-primary" data-entity-action="save">Save ${attr(entity)}</button>` +
    `</${OVERLAY}>`
  );
};

export default {
  title: 'Components/Organisms/Entity Form',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {fields: WIDGET_FIELDS, values: WIDGET_VALUES, mode: 'edit', entity: 'widget', saving: false, submitted: false},
  render: form
};

export const Default = {};

export const New = {args: {mode: 'new', values: {}}};

export const Empty = {args: {fields: [], values: {}}};

// Description is empty and the form was submitted: one error in the summary and on the field.
export const WithErrors = {args: {values: {...WIDGET_VALUES, description: ''}, submitted: true}};

export const Saving = {args: {saving: true}};

export const LongText = {
  args: {
    entity: 'taxonomy entry for the enrolled learner programme',
    values: {
      ...WIDGET_VALUES,
      name: 'Learning credits about to expire for every enrolled professional certification programme across all regions',
      source: 'Enterprise learning management system with partner catalogues and external credentials'
    }
  }
};

export const EdgeValues = {
  args: {
    values: {...WIDGET_VALUES, key: '0', name: '-5', source: '1000000', description: 'Zero, negative and very large values stay plain text.'}
  }
};

export const InDrawer = {args: {}, render: drawer, play: wireFooter};
