import {widgetMock} from '@playbook/mocks';
import './index.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-status-card';

const attr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default {
  title: 'Widgets/Status Card',
  args: {
    heading: 'Open incidents',
    table: 'incident',
    query: 'active=true'
  },
  render: ({heading, table, query}) =>
    `<x-2350307-dashboar-dashboard-boilerplate-status-card heading="${attr(heading)}" table="${attr(table)}" query="${attr(query)}"></x-2350307-dashboar-dashboard-boilerplate-status-card>`
};

export const Ok = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {count: 3, level: 'ok'})]}
  }
};

export const Warning = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {count: 12, level: 'warning'})]}
  }
};

export const Critical = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {count: 75, level: 'critical'})]}
  }
};

export const LargeCount = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {count: 1234, level: 'critical'})]}
  }
};

export const Loading = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, null, {pending: true})]}
  }
};

export const Error = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, null, {status: 500})]}
  }
};

export const Forbidden = {
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {error: 'forbidden'})]}
  }
};

export const LongHeading = {
  args: {
    heading:
      'Open incidents assigned to the network operations group in the EMEA region'
  },
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {count: 3, level: 'ok'})]}
  }
};

export const DefaultHeading = {
  args: {heading: ''},
  parameters: {
    aiux: {mocks: [widgetMock(TAG, {count: 3, level: 'ok'})]}
  }
};
