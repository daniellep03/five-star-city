import { pool } from '../db/pool.js';
import {
  MemoryFavoriteRepository,
  MemorySearchHistoryRepository,
  MemoryUserRepository,
} from './memory.js';
import {
  PostgresFavoriteRepository,
  PostgresSearchHistoryRepository,
  PostgresUserRepository,
} from './postgres.js';
import type { FavoriteRepository, SearchHistoryRepository, UserRepository } from './types.js';

/**
 * FACTORY: selects the Postgres or in-memory repository set based on whether a
 * connection pool exists. The rest of the app imports these singletons and never
 * knows which backend is in use.
 */
export const users: UserRepository = pool
  ? new PostgresUserRepository(pool)
  : new MemoryUserRepository();

export const favorites: FavoriteRepository = pool
  ? new PostgresFavoriteRepository(pool)
  : new MemoryFavoriteRepository();

export const searchHistory: SearchHistoryRepository = pool
  ? new PostgresSearchHistoryRepository(pool)
  : new MemorySearchHistoryRepository();
