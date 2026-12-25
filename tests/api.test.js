'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, beforeEach, test } = require('node:test');
const { createApp } = require('../src/app');

const BASE_URL = 'http://short.test';

// In-memory replacement for the PostgreSQL store, so the tests need no database.
function createFakeStore() {
  const links = [];
  return {
    online: true,
    async create(originalUrl) {
      const link = {
        code: `code${String(links.length).padStart(3, '0')}`,
        original_url: originalUrl,
        visits: 0,
        created_at: new Date(),
      };
      links.unshift(link);
      return link;
    },
    async list() {
      return links;
    },
    async visit(code) {
      const link = links.find((item) => item.code === code);
      if (!link) {
        return null;
      }
      link.visits += 1;
      return link.original_url;
    },
    async ping() {
      if (!this.online) {
        throw new Error('database is offline');
      }
    },
  };
}

let store;
let server;
let address;

before(async () => {
  // Forward to the current store, so every test can start with an empty one.
  const currentStore = {
    create: (url) => store.create(url),
    list: () => store.list(),
    visit: (code) => store.visit(code),
    ping: () => store.ping(),
  };
  // Port 0 asks the operating system for any free port.
  server = createApp({ store: currentStore, baseUrl: BASE_URL }).listen(0);
  await once(server, 'listening');
  address = `http://localhost:${server.address().port}`;
});

beforeEach(() => {
  store = createFakeStore();
});

after(() => {
  server.close();
  server.closeAllConnections();
});

const get = (path) => fetch(address + path, { redirect: 'manual' });

const postRaw = (body) =>
  fetch(`${address}/api/links`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

const postLink = (url) => postRaw(JSON.stringify({ url }));

test('GET / serves the web page', async () => {
  const res = await get('/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(await res.text(), /<form id="link-form"/);
});

test('GET /health returns 200 when the database is connected', async () => {
  const res = await get('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok', database: 'connected' });
});

test('GET /health returns 503 when the database is offline', async (t) => {
  t.mock.method(console, 'error', () => {});
  store.online = false;
  const res = await get('/health');
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { status: 'error', database: 'disconnected' });
});

test('POST /api/links creates a short link', async () => {
  const res = await postLink('https://example.com/page?a=1');
  assert.equal(res.status, 201);
  const link = await res.json();
  assert.equal(link.originalUrl, 'https://example.com/page?a=1');
  assert.equal(link.shortUrl, `${BASE_URL}/${link.code}`);
  assert.equal(link.visits, 0);
});

test('POST /api/links returns 400 for invalid input and stores nothing', async () => {
  const responses = await Promise.all([
    postLink('ftp://example.com'),
    postLink('javascript:alert(1)'),
    postLink('not a url'),
    postLink(undefined),
    postRaw('{broken json'),
    fetch(`${address}/api/links`, { method: 'POST' }),
  ]);
  assert.deepEqual(responses.map((res) => res.status), [400, 400, 400, 400, 400, 400]);
  assert.equal((await store.list()).length, 0);
});

test('GET /api/links lists the links', async () => {
  await postLink('https://example.com/one');
  await postLink('https://example.com/two');
  const res = await get('/api/links');
  assert.equal(res.status, 200);
  const links = await res.json();
  assert.deepEqual(
    links.map((link) => link.originalUrl),
    ['https://example.com/two', 'https://example.com/one']
  );
});

test('GET /:code redirects to the original URL and counts the visit', async () => {
  const { code } = await (await postLink('https://example.com/target')).json();

  const res = await get(`/${code}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://example.com/target');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  await get(`/${code}`);

  const [link] = await (await get('/api/links')).json();
  assert.equal(link.visits, 2);
});

test('unknown codes and paths return 404', async () => {
  for (const path of ['/missing', '/abc', '/%00', '/api/unknown', '/a/b']) {
    const res = await get(path);
    assert.equal(res.status, 404, `expected 404 for ${path}`);
  }
});

test('malformed codes never reach the database', async (t) => {
  const visit = t.mock.method(store, 'visit');
  await get('/%00');
  await get('/abc');
  assert.equal(visit.mock.callCount(), 0);
});

test('unexpected errors return 500 without leaking details', async (t) => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(store, 'list', async () => {
    throw new Error('secret database detail');
  });
  const res = await get('/api/links');
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: 'Internal server error' });
});
