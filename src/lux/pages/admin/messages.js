import {i18n} from '@servicenow/aiux/aiux-services';

// Every translatable string of the Admin page. Record content (names, keys,
// rule values) is data and is not translated. Entity names (widget, taxonomy
// entry, ...) are passed as parameters, never joined into sentences by hand.
export function messages() {
  return {
    // Page title and document title.
    title: i18n.getMessage('Manage'),
    header: {
      eyebrow: i18n.getMessage('Admin'),
      title: i18n.getMessage('Administration'),
      lead: i18n.getMessage('Manage card configuration and taxonomy, review exposures and tune scoring rules.')
    },
    tabs: {
      widgets: {
        // Translator: tab label, and the section heading is the title below.
        label: i18n.getMessage('Widgets'),
        title: i18n.getMessage('Manage widgets'),
        description: i18n.getMessage('Configure card templates, intent targeting, eligibility and strategic boosts.'),
        // Translator: the entity name used in "New widget", "Save widget" and dialogs.
        entity: i18n.getMessage('widget'),
        tableLabel: i18n.getMessage('Widget records'),
        emptyHeading: i18n.getMessage('No widgets'),
        emptyBody: i18n.getMessage('Add a widget to start showing cards.'),
        noMatchBody: i18n.getMessage('No widget matches the filters.')
      },
      taxonomy: {
        label: i18n.getMessage('Taxonomy'),
        title: i18n.getMessage('Manage intent taxonomy'),
        description: i18n.getMessage('Maintain the JTBD, category, sub-category and intent hierarchy used for matching.'),
        entity: i18n.getMessage('taxonomy entry'),
        tableLabel: i18n.getMessage('Taxonomy records'),
        emptyHeading: i18n.getMessage('No taxonomy entries'),
        emptyBody: i18n.getMessage('Add an intent to start matching.'),
        noMatchBody: i18n.getMessage('No intent matches the filters.')
      },
      config: {
        label: i18n.getMessage('Config'),
        title: i18n.getMessage('Manage scoring rules'),
        description: i18n.getMessage('Review and tune the configuration that controls ranking weights and penalties.'),
        entity: i18n.getMessage('config rule'),
        tableLabel: i18n.getMessage('Config records'),
        emptyHeading: i18n.getMessage('No rules'),
        emptyBody: i18n.getMessage('No scoring rule is configured.'),
        noMatchBody: i18n.getMessage('No scoring rule matches the filters.')
      },
      exposures: {
        label: i18n.getMessage('Exposures'),
        title: i18n.getMessage('Manage exposures'),
        description: i18n.getMessage('Inspect per-user exposure counters and the latest engagement timestamps.'),
        entity: i18n.getMessage('exposure'),
        tableLabel: i18n.getMessage('Exposure records'),
        emptyHeading: i18n.getMessage('No exposures'),
        emptyBody: i18n.getMessage('No user has been exposed to a widget yet.'),
        noMatchBody: i18n.getMessage('No exposure matches the filters.')
      }
    },
    // Column and filter field labels, per entity and key.
    columns: {
      widgets: {
        name: i18n.getMessage('Name'),
        key: i18n.getMessage('Widget key'),
        type: i18n.getMessage('Type'),
        contentType: i18n.getMessage('Content type'),
        source: i18n.getMessage('Source system'),
        boost: i18n.getMessage('Boost tier'),
        active: i18n.getMessage('Active')
      },
      taxonomy: {
        name: i18n.getMessage('Intent'),
        tid: i18n.getMessage('Taxonomy ID'),
        jtbd: i18n.getMessage('JTBD tag'),
        cat: i18n.getMessage('Intent category'),
        sub: i18n.getMessage('Intent sub-category')
      },
      config: {
        name: i18n.getMessage('Rule key'),
        value: i18n.getMessage('Value'),
        type: i18n.getMessage('Type'),
        desc: i18n.getMessage('Description')
      },
      exposures: {
        name: i18n.getMessage('Name'),
        widget: i18n.getMessage('Widget'),
        task: i18n.getMessage('Task ID'),
        count: i18n.getMessage('Exposure count'),
        seen: i18n.getMessage('Last exposed'),
        eng: i18n.getMessage('Last engaged')
      }
    },
    // Editor field labels, per entity and field name.
    fields: {
      widgets: {
        key: i18n.getMessage('Widget key'),
        name: i18n.getMessage('Title'),
        description: i18n.getMessage('Short description'),
        type: i18n.getMessage('Type'),
        contentType: i18n.getMessage('Content type'),
        source: i18n.getMessage('Source system'),
        boost: i18n.getMessage('Boost tier'),
        active: i18n.getMessage('Active')
      },
      taxonomy: {
        name: i18n.getMessage('Intent'),
        tid: i18n.getMessage('Taxonomy ID'),
        jtbd: i18n.getMessage('JTBD tag'),
        cat: i18n.getMessage('Intent category'),
        sub: i18n.getMessage('Intent sub-category')
      },
      config: {
        name: i18n.getMessage('Rule key'),
        value: i18n.getMessage('Value'),
        type: i18n.getMessage('Type'),
        desc: i18n.getMessage('Description')
      },
      exposures: {
        name: i18n.getMessage('Name'),
        widget: i18n.getMessage('Widget'),
        task: i18n.getMessage('Task ID'),
        count: i18n.getMessage('Exposure count')
      }
    },
    // Boost tier choices: the value '' is no strategic boost.
    boostOptions: {
      '': i18n.getMessage('No strategic boost'),
      1: i18n.getMessage('Tier 1'),
      2: i18n.getMessage('Tier 2'),
      3: i18n.getMessage('Tier 3')
    },
    // Labels of the Active badge.
    yes: i18n.getMessage('Yes'),
    no: i18n.getMessage('No'),
    // Toast texts. The entity name is the tab's entity label.
    toast: {
      saved: (entity) => i18n.getMessage('Saved {0}.', [entity]),
      deleted: (entity) => i18n.getMessage('Deleted the {0}.', [entity]),
      deleteFailed: (entity) => i18n.getMessage('The {0} could not be deleted. Try again.', [entity])
    },
    // Save failure texts, one per service code.
    saveError: {
      required: (field) => i18n.getMessage('{0} is required', [field]),
      duplicate: (entity, field) => i18n.getMessage('A {0} with this {1} already exists.', [entity, field]),
      invalid: (field) => i18n.getMessage('{0} must be a number', [field]),
      notFound: (entity) => i18n.getMessage('This {0} no longer exists. Refresh and try again.', [entity]),
      failed: (entity) => i18n.getMessage('The {0} was not saved. Try again.', [entity])
    }
  };
}
