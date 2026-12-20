import {json} from '@playbook/story';
import './feed-card.js';
import {FEED_ITEM, FEED_ITEMS} from '../../fixtures/content.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-feed-card';

// Attributes map one-to-one to the component's properties. `flipped` is a boolean attribute.
const render = ({item, flipped}) => `<${TAG} item="${json(item)}"${flipped ? ' flipped' : ''}></${TAG}>`;

const AWARENESS = FEED_ITEMS.find((item) => item.type === 'Awareness');
const NOT_NEW = FEED_ITEMS.find((item) => !item.isNew);

export default {
  title: 'Components/Organisms/Feed Card',
  // Presentational: no platform calls. The empty list makes any call fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {item: FEED_ITEM, flipped: false},
  render
};

export const Default = {};

export const Empty = {
  args: {
    item: {
      id: 'empty',
      title: '',
      type: '',
      priority: '',
      ref: '',
      isNew: false,
      description: '',
      source: '',
      due: '',
      rank: null,
      scores: null,
      intentNote: '',
      href: ''
    }
  }
};

export const LongText = {
  args: {
    item: {
      ...FEED_ITEM,
      title: 'Your support engineer asked for the diagnostic bundle from the affected laptop, the VPN client log and the network trace before the case can move on',
      ref: 'CASE-CUSTOMER-SERVICE-ESCALATION-2026-REGION-EMEA-0000000001',
      description:
        'Your support engineer asked for logs before they can continue. Attach the diagnostic bundle from the affected laptop and the VPN client log, then reply on the case so the investigation can resume.',
      source: 'Customer Service Operations for the Enterprise Support Organisation',
      due: 'Monday, 22 December 2026 at 17:00 in your local time zone'
    }
  }
};

// A zero score with the maximum fatigue penalty and a rank above nine.
export const EdgeValues = {
  args: {
    item: {
      ...FEED_ITEMS[5],
      rank: 12,
      scores: {importance: 0, intent: 0, time: 0, exposures: 14, core: 0, fatigue: 30, boost: 0, final: 0}
    }
  }
};

export const Flipped = {
  args: {flipped: true}
};

export const Awareness = {
  args: {item: AWARENESS}
};

export const NotNew = {
  args: {item: NOT_NEW}
};

// The due date as the feed sends it (a date-only ISO string): the card formats it for display.
export const IsoDue = {
  args: {item: {...FEED_ITEM, due: '2026-12-19'}}
};
