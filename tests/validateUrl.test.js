'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { normalizeUrl } = require('../src/validateUrl');

test('accepts http and https URLs', () => {
  assert.equal(normalizeUrl('http://example.com/a'), 'http://example.com/a');
  assert.equal(normalizeUrl('  HTTPS://Example.com  '), 'https://example.com/');
});

test('rejects other protocols, malformed URLs and wrong types', () => {
  const invalid = [
    'ftp://example.com',
    'javascript:alert(1)',
    'data:text/html,hello',
    'example.com',
    'http://',
    'http://a b',
    '',
    null,
    undefined,
    42,
    {},
  ];
  for (const input of invalid) {
    assert.equal(normalizeUrl(input), null, `expected ${String(input)} to be rejected`);
  }
});

test('accepts at most 2048 characters', () => {
  const prefix = 'https://example.com/';
  const longest = prefix + 'a'.repeat(2048 - prefix.length);
  assert.equal(normalizeUrl(longest), longest);
  assert.equal(normalizeUrl(`${longest}a`), null);
});

test('escapes HTML characters in the query string', () => {
  assert.doesNotMatch(normalizeUrl('https://example.com/?q=<script>'), /[<>]/);
});
