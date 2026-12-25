'use strict';

const { createApp } = require('./app');
const { loadConfig } = require('./config');
const { createPool, initSchema } = require('./db');
const { createLinkStore } = require('./linkStore');

async function main() {
  const config = loadConfig();
  const pool = createPool(config.db);
  await initSchema(pool);

  const app = createApp({ store: createLinkStore(pool), baseUrl: config.baseUrl });
  const server = app.listen(config.port, (err) => {
    if (err) {
      console.error('Failed to start:', err.message);
      process.exit(1);
    }
    console.log(`QuickLink-API is listening on port ${config.port}`);
  });

  // "docker stop" sends SIGTERM: finish open requests, then close the database.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('Failed to start:', err.message || err.code || err);
  process.exit(1);
});
