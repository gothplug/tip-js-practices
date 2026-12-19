import { once } from 'node:events';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createRequestTracker, createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

let logger = createLogger();
let pool;

try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString, { logger });
  const store = createPostgresStore(pool);
  const requestTracker = createRequestTracker();
  const server = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
    logger,
    requestTracker,
  }).listen(config.port, config.host);
  await once(server, 'listening');

  const shutdown = createShutdown({ server, pool, logger, requestTracker });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal).then(
        () => {
          process.exitCode = 0;
        },
        () => {
          process.exitCode = 1;
          process.exit();
        },
      );
    });
  }
  logger.info('server_started', {
    host: config.host,
    port: config.port,
    version: config.releaseVersion,
  });
} catch (error) {
  logger.error('startup_failed', {
    reason: error?.code === 'EADDRINUSE' ? 'address_in_use' : 'startup_error',
  });
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
