const ALLOWED_TABLES = ['incident', 'problem', 'change_request'];
const DEFAULT_TABLE = 'incident';
const DEFAULT_FILTER = 'active';
// Filter keys map to fixed encoded queries. Client strings never reach
// addEncodedQuery, so the browser cannot probe fields it cannot read.
const FILTERS = {
  active: 'active=true',
  high_priority: 'active=true^priority=1'
};

export default function server(data, options, _input) {
  const table = options?.table || DEFAULT_TABLE;
  const filter = options?.filter || DEFAULT_FILTER;

  if (!ALLOWED_TABLES.includes(table)) {
    data.error = 'unsupported_table';
    return;
  }
  if (!Object.prototype.hasOwnProperty.call(FILTERS, filter)) {
    data.error = 'unsupported_filter';
    return;
  }

  const ga = new GlideAggregate(table);
  // Totals for these allowlisted tables are deliberately visible to any user
  // with table read access. Row-level ACLs are not applied to aggregate counts.
  if (!ga.canRead()) {
    data.error = 'forbidden';
    return;
  }

  ga.addEncodedQuery(FILTERS[filter]);
  ga.addAggregate('COUNT');
  ga.query();

  const count = ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0;
  data.count = count;
  data.level = count >= 50 ? 'critical' : count >= 10 ? 'warning' : 'ok';
}
