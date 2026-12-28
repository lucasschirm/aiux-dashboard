import {i18n} from '@servicenow/aiux/aiux-services';

// Every translatable string of the incident pages. Record data (numbers, short
// descriptions, names) comes from the instance and is not translated here.
export function messages() {
  return {
    // Page title and document title on the list.
    title: i18n.getMessage('Incidents'),
    // Document title on the form before the record header publishes the record's own.
    recordTitle: i18n.getMessage('Incident'),
    // Link above the form that returns to the list.
    back: i18n.getMessage('Back to incidents'),
    // Heading shown for an id that is not a record id.
    notFound: i18n.getMessage('Incident not found')
  };
}
