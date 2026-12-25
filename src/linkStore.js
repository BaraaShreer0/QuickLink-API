'use strict';

const { generateCode } = require('./shortCode');

const UNIQUE_VIOLATION = '23505';
const MAX_ATTEMPTS = 5;

// All SQL lives here. User input is only ever passed as a parameter ($1, $2),
// never concatenated into the query text.
function createLinkStore(pool) {
  return {
    async create(originalUrl) {
      for (let attempt = 1; ; attempt += 1) {
        try {
          const { rows } = await pool.query(
            `INSERT INTO links (code, original_url)
             VALUES ($1, $2)
             RETURNING code, original_url, visits, created_at`,
            [generateCode(), originalUrl]
          );
          return rows[0];
        } catch (err) {
          // The random code is already taken: try again with a new one.
          if (err.code !== UNIQUE_VIOLATION || attempt >= MAX_ATTEMPTS) {
            throw err;
          }
        }
      }
    },

    async list() {
      const { rows } = await pool.query(
        `SELECT code, original_url, visits, created_at
         FROM links
         ORDER BY id DESC`
      );
      return rows;
    },

    // Counting and reading in one statement keeps the counter correct even
    // when many visitors open the same link at the same time.
    async visit(code) {
      const { rows } = await pool.query(
        `UPDATE links
         SET visits = visits + 1
         WHERE code = $1
         RETURNING original_url`,
        [code]
      );
      return rows.length > 0 ? rows[0].original_url : null;
    },

    async ping() {
      await pool.query('SELECT 1');
    },
  };
}

module.exports = { createLinkStore };
