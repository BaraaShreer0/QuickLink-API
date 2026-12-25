'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createLinkStore } = require('../src/linkStore');
const { generateCode, isValidCode } = require('../src/shortCode');

const duplicateCode = () => Object.assign(new Error('duplicate key'), { code: '23505' });

test('generated codes are valid and different', () => {
  const codes = Array.from({ length: 1000 }, generateCode);
  assert.ok(codes.every(isValidCode));
  assert.equal(new Set(codes).size, codes.length);
});

test('create passes the URL as a query parameter, not inside the SQL', async () => {
  const url = "https://example.com/?q='; DROP TABLE links; --";
  const calls = [];
  const pool = {
    async query(sql, params) {
      calls.push({ sql, params });
      return { rows: [{ code: params[0], original_url: params[1] }] };
    },
  };

  await createLinkStore(pool).create(url);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].params[1], url);
  assert.ok(!calls[0].sql.includes('DROP TABLE'));
});

test('create tries another code when the first one is taken', async () => {
  const usedCodes = [];
  const pool = {
    async query(sql, params) {
      usedCodes.push(params[0]);
      if (usedCodes.length === 1) {
        throw duplicateCode();
      }
      return { rows: [{ code: params[0] }] };
    },
  };

  const link = await createLinkStore(pool).create('https://example.com/');

  assert.equal(usedCodes.length, 2);
  assert.notEqual(usedCodes[0], usedCodes[1]);
  assert.equal(link.code, usedCodes[1]);
});

test('create gives up after five taken codes', async () => {
  let attempts = 0;
  const pool = {
    async query() {
      attempts += 1;
      throw duplicateCode();
    },
  };

  await assert.rejects(createLinkStore(pool).create('https://example.com/'), { code: '23505' });
  assert.equal(attempts, 5);
});
