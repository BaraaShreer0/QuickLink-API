'use strict';

const { Pool } = require('pg');

const CREATE_LINKS_TABLE = `
  CREATE TABLE IF NOT EXISTS links (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code         VARCHAR(16) NOT NULL UNIQUE,
    original_url TEXT        NOT NULL,
    visits       INTEGER     NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
  )
`;

function createPool(dbConfig) {
  const pool = new Pool({ ...dbConfig, connectionTimeoutMillis: 3000 });

  // Without this listener, a dropped idle connection would crash the process.
  pool.on('error', (err) => {
    console.error('Unexpected database connection error:', err.message);
  });

  return pool;
}

// Safe to run on every start: the table is only created when it is missing.
async function initSchema(pool) {
  await pool.query(CREATE_LINKS_TABLE);
}

module.exports = { createPool, initSchema };
