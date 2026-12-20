import {json} from '@playbook/story';
import './admin-template.js';
import {
  ADMIN_DATA,
  ADMIN_DELETE_CONFIRM,
  ADMIN_EDITOR_OPEN,
  ADMIN_EMPTY,
  ADMIN_ERROR,
  ADMIN_FILTER_ERRORS,
  ADMIN_LOADING,
  ADMIN_LONG_TEXT,
  ADMIN_TAXONOMY
} from '../../fixtures/admin.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-admin-template';

const SAVE_ERROR = 'Widget key "learning_credits" already exists. Choose another key.';

const render = ({data}) => `<${TAG} data="${json(data)}"></${TAG}>`;

// The editor opens (ADMIN_EDITOR_OPEN), Save goes through the real save flow, and then the host reports
// the failure. The result echoes the saveId of the save the component emitted, as a real host does.
async function saveFails({canvasElement}) {
  const element = canvasElement.querySelector(TAG);
  if (!element) throw new Error('EditorSaveError: the admin template is not rendered');
  await element.updateComplete;
  const save = element.shadowRoot?.querySelector('div[slot="footer"] .save-btn');
  if (!save) throw new Error('EditorSaveError: the editor is not open, so Save is missing');
  let emitted = null;
  element.addEventListener('dbp-admin:save', (event) => {
    emitted = event.detail;
  }, {once: true});
  save.click();
  if (!emitted) throw new Error('EditorSaveError: Save did not emit dbp-admin:save');
  await element.updateComplete;
  element.data = {...element.data, editor: {saveStatus: {state: 'error', message: SAVE_ERROR, saveId: emitted.saveId}}};
  await element.updateComplete;
}

export default {
  title: 'Components/Templates/Admin Template',
  args: {data: ADMIN_DATA},
  parameters: {layout: 'fullscreen', aiux: {mocks: []}},
  render
};

export const Default = {};

export const Loading = {args: {data: ADMIN_LOADING}};

export const Empty = {args: {data: ADMIN_EMPTY}};

export const Error = {args: {data: ADMIN_ERROR}};

export const LongText = {args: {data: ADMIN_LONG_TEXT}};

export const EditorOpen = {args: {data: ADMIN_EDITOR_OPEN}};

export const EditorSaveError = {args: {data: ADMIN_EDITOR_OPEN}, play: saveFails};

export const DeleteConfirm = {args: {data: ADMIN_DELETE_CONFIRM}};

export const FilterErrors = {args: {data: ADMIN_FILTER_ERRORS}};

export const TaxonomyTab = {args: {data: ADMIN_TAXONOMY}};
