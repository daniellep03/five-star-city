import pg from 'pg';
import { config } from '../config.js';
import { logger } from '../logging/logger.js';

/**
 * A single shared Postgres connection pool — or `null` when no DATABASE_URL is
 * set, in which case the app transparently uses in-memory repositories. This is
 * what lets Five-Star City run with zero database setup during development.
 */
export const pool: pg.Pool | null = config.databaseUrl
  ? new pg.Pool({ connectionString: config.databaseUrl })
  : null;

if (pool) {
  logger.info({ event: 'db_mode', mode: 'postgres' }, 'Using Postgres persistence');
} else {
  logger.warn(
    { event: 'db_mode', mode: 'memory' },
    'No DATABASE_URL set — using in-memory stores (data resets on restart)',
  );
}
