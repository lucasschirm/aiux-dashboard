const ALLOWED_TABLES = ['incident', 'problem', 'change_request'];
const DEFAULT_TABLE = 'incident';
const DEFAULT_QUERY = 'active=true';

export default function server(data, options, _input) {
  const table = options?.table || DEFAULT_TABLE;
  const query = options?.query || DEFAULT_QUERY;

  if (!ALLOWED_TABLES.includes(table)) {
    data.error = 'unsupported_table';
    return;
  }

  const ga = new GlideAggregate(table);
  if (!ga.canRead()) {
    data.error = 'forbidden';
    return;
  }

  ga.addEncodedQuery(query);
  ga.addAggregate('COUNT');
  ga.query();

  const count = ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0;
  data.count = count;
  data.level = count >= 50 ? 'critical' : count >= 10 ? 'warning' : 'ok';
}
