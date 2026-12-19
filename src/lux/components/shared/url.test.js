import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {safeHref} from './url.js';

describe('safeHref', () => {
  it('keeps relative, fragment and query URLs', () => {
    assert.equal(safeHref('/records/98354e68'), '/records/98354e68');
    assert.equal(safeHref('#logs'), '#logs');
    assert.equal(safeHref('?range=28d'), '?range=28d');
    assert.equal(safeHref('logs'), 'logs');
  });
  it('keeps http, https, mailto and tel', () => {
    assert.equal(safeHref('https://developer.servicenow.com'), 'https://developer.servicenow.com');
    assert.equal(safeHref('HTTP://example.com'), 'HTTP://example.com');
    assert.equal(safeHref('mailto:a@example.com'), 'mailto:a@example.com');
    assert.equal(safeHref('tel:+15551234'), 'tel:+15551234');
  });
  it('drops script-capable and protocol-relative URLs', () => {
    assert.equal(safeHref('javascript:alert(1)'), '');
    assert.equal(safeHref(' JavaScript:alert(1)'), '');
    assert.equal(safeHref('java\tscript:alert(1)'), '');
    assert.equal(safeHref('java\nscript:alert(1)'), '');
    assert.equal(safeHref('data:text/html,<script>alert(1)</script>'), '');
    assert.equal(safeHref('vbscript:msgbox(1)'), '');
    assert.equal(safeHref('//evil.example.com'), '');
    assert.equal(safeHref('\\\\evil.example.com'), '');
    assert.equal(safeHref('/\\evil.example.com'), '');
    assert.equal(safeHref('\\/evil.example.com'), '');
    assert.equal(safeHref('\u0001javascript:alert(1)'), '');
  });
  it('drops non-strings and empty values', () => {
    assert.equal(safeHref(null), '');
    assert.equal(safeHref(undefined), '');
    assert.equal(safeHref(42), '');
    assert.equal(safeHref('   '), '');
  });
});
