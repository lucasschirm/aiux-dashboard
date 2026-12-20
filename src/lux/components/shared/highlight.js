// Splits text around the first case-insensitive match of query, for <mark>.
export function splitHighlight(text, query) {
  const source = text == null ? '' : String(text);
  if (!source) return [];
  const needle = String(query ?? '').trim().slice(0, 200).toLowerCase();
  const at = needle ? source.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return [{text: source, hit: false}];
  return [
    {text: source.slice(0, at), hit: false},
    {text: source.slice(at, at + needle.length), hit: true},
    {text: source.slice(at + needle.length), hit: false}
  ].filter((part) => part.text);
}
