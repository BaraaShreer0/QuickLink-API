'use strict';

// Every setting comes from environment variables so that the same code runs
// unchanged on a laptop, in a container and in CI.

function readPort(name, fallback) {
  const raw = process.env[name] || String(fallback);
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a port number between 1 and 65535, got "${raw}"`);
  }
  return port;
}

function readRequired(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function loadConfig() {
  const port = readPort('PORT', 3000);

  return {
    port,
    // Public address used to build short links, without a trailing slash.
    baseUrl: (process.env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
    db: {
      host: process.env.DB_HOST || 'localhost',
      port: readPort('DB_PORT', 5432),
      database: readRequired('DB_NAME'),
      user: readRequired('DB_USER'),
      password: readRequired('DB_PASSWORD'),
    },
  };
}

module.exports = { loadConfig };
