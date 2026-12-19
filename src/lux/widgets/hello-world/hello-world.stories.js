import {widgetMock} from '@playbook/mocks';
import './index.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-hello-world';

export default {
  title: 'Widgets/Hello World',
  render: () => `<${TAG}></${TAG}>`
};

export const Default = {
  parameters: {
    aiux: {
      mocks: [widgetMock(TAG, {greeting: 'Hello from a mock server script'})]
    }
  }
};

export const Fallback = {
  parameters: {
    aiux: {
      mocks: [widgetMock(TAG, {})]
    }
  }
};
