'use strict';

const path = require('node:path');
const express = require('express');
const { isValidCode } = require('./shortCode');
const { normalizeUrl } = require('./validateUrl');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// The store is passed in instead of imported, so tests can replace the real
// database with a simple in-memory version.
function createApp({ store, baseUrl }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  const toResponse = (link) => ({
    code: link.code,
    shortUrl: `${baseUrl}/${link.code}`,
    originalUrl: link.original_url,
    visits: link.visits,
    createdAt: link.created_at,
  });

  app.get('/health', async (req, res) => {
    try {
      await store.ping();
      res.json({ status: 'ok', database: 'connected' });
    } catch (err) {
      console.error('Health check failed:', err.message);
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  app.post('/api/links', async (req, res) => {
    const url = normalizeUrl(req.body?.url);
    if (!url) {
      return res.status(400).json({ error: 'A valid http or https URL is required' });
    }
    const link = await store.create(url);
    return res.status(201).json(toResponse(link));
  });

  app.get('/api/links', async (req, res) => {
    const links = await store.list();
    res.json(links.map(toResponse));
  });

  // Unknown API paths stop here and never reach the short-code route.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Serves the web page at / together with its CSS and JavaScript.
  app.use(express.static(PUBLIC_DIR));

  // Must stay after /health and /api because it matches any single segment.
  app.get('/:code', async (req, res) => {
    const { code } = req.params;
    const originalUrl = isValidCode(code) ? await store.visit(code) : null;
    if (!originalUrl) {
      return res.status(404).json({ error: 'Short link not found' });
    }
    // A cached redirect would skip the server, and the visit would be missed.
    res.set('Cache-Control', 'no-store');
    return res.redirect(302, originalUrl);
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Express recognizes an error handler by its four parameters.
  app.use((err, req, res, next) => {
    if (res.headersSent) {
      return next(err);
    }
    // Client mistakes such as malformed JSON carry a 4xx status.
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: 'Invalid request' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
