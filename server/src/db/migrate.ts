import { pool } from './pool.js';
import { SCHEMA_SQL } from './schema.js';
import { logger } from '../logging/logger.js';

/**
 * Applies the schema to the configured Postgres database. Run with `npm run
 * migrate` after setting DATABASE_URL. Idempotent — safe to run repeatedly.
 */
async function migrate(): Promise<void> {
  if (!pool) {
    logger.error(
      { event: 'migrate_skipped' },
      'DATABASE_URL is not set — nothing to migrate. Set it and re-run.',
    );
    process.exit(1);
  }
  await pool.query(SCHEMA_SQL);
  logger.info({ event: 'migrate_complete' }, 'Schema applied successfully');
  await pool.end();
}

migrate().catch((err: unknown) => {
  logger.error(
    { event: 'migrate_failed', message: err instanceof Error ? err.message : String(err) },
    'Migration failed',
  );
  process.exit(1);
});
