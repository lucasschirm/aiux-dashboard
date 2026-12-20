import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {splitHighlight} from './highlight.js';

describe('splitHighlight', () => {
  it('marks the first case-insensitive match', () => {
    assert.deepEqual(splitHighlight('Task timeout after timeout', 'TIMEOUT'), [
      {text: 'Task ', hit: false},
      {text: 'timeout', hit: true},
      {text: ' after timeout', hit: false}
    ]);
  });
  it('returns one plain part for an empty or missing query', () => {
    assert.deepEqual(splitHighlight('abc', ''), [{text: 'abc', hit: false}]);
    assert.deepEqual(splitHighlight('abc', '  '), [{text: 'abc', hit: false}]);
    assert.deepEqual(splitHighlight('abc', 'zzz'), [{text: 'abc', hit: false}]);
  });
  it('handles empty text', () => {
    assert.deepEqual(splitHighlight('', 'a'), []);
    assert.deepEqual(splitHighlight(null, 'a'), []);
  });
});
