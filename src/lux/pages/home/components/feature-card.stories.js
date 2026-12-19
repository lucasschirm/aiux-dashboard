import './feature-card.js';

const TAG = 'x-2350307-dashboar-dashboard-boilerplate-feature-card';

// Escape attribute values: render returns a string, not a Lit template.
const attr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default {
  title: 'Components/Feature Card',
  // The card makes no platform calls. An empty mock list keeps it that way:
  // any /api/now/ request would be unmocked and fail the smoke test.
  parameters: {aiux: {mocks: []}},
  args: {
    index: '01',
    title: 'Documentation',
    description:
      'Explore the AIUX docs for components, APIs, and guides to build your ServiceNow experience.',
    href: 'https://developer.servicenow.com',
    linkLabel: 'Learn'
  },
  // Lit maps the linkLabel property to the lowercase `linklabel` attribute.
  render: ({index, title, description, href, linkLabel}) =>
    `<${TAG} index="${attr(index)}" title="${attr(title)}" description="${attr(description)}" href="${attr(href)}" linklabel="${attr(linkLabel)}"></${TAG}>`
};

export const Default = {};

export const WithoutLink = {
  args: {href: '', linkLabel: ''}
};

export const LongText = {
  args: {
    title:
      'AI-ready out of the box with agent skills and linting rules configured for every page',
    description:
      'Start building with AIUX agent skills and linting rules already configured, so your AI coding agent understands your project conventions from the very first prompt without extra setup.',
    linkLabel: 'Build a very long call to action label'
  }
};
