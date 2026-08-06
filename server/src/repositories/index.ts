import { pool } from '../db/pool.js';
import {
  MemoryBlockRepository,
  MemoryCollectionRepository,
  MemoryFavoriteRepository,
  MemoryInvitationRepository,
  MemoryJournalRepository,
  MemoryPrivacySettingsRepository,
  MemoryReportRepository,
  MemoryReviewRepository,
  MemorySearchHistoryRepository,
  MemoryUserRepository,
} from './memory.js';
import {
  PostgresBlockRepository,
  PostgresCollectionRepository,
  PostgresFavoriteRepository,
  PostgresInvitationRepository,
  PostgresJournalRepository,
  PostgresPrivacySettingsRepository,
  PostgresReportRepository,
  PostgresReviewRepository,
  PostgresSearchHistoryRepository,
  PostgresUserRepository,
} from './postgres.js';
import type {
  BlockRepository,
  CollectionRepository,
  FavoriteRepository,
  InvitationRepository,
  JournalRepository,
  PrivacySettingsRepository,
  ReportRepository,
  ReviewRepository,
  SearchHistoryRepository,
  UserRepository,
} from './types.js';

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

export const privacySettings: PrivacySettingsRepository = pool
  ? new PostgresPrivacySettingsRepository(pool)
  : new MemoryPrivacySettingsRepository();

export const collections: CollectionRepository = pool
  ? new PostgresCollectionRepository(pool)
  : new MemoryCollectionRepository();

export const reviews: ReviewRepository = pool
  ? new PostgresReviewRepository(pool)
  : new MemoryReviewRepository();

export const journal: JournalRepository = pool
  ? new PostgresJournalRepository(pool)
  : new MemoryJournalRepository();

export const invitations: InvitationRepository = pool
  ? new PostgresInvitationRepository(pool)
  : new MemoryInvitationRepository();

export const blocks: BlockRepository = pool
  ? new PostgresBlockRepository(pool)
  : new MemoryBlockRepository();

export const reports: ReportRepository = pool
  ? new PostgresReportRepository(pool)
  : new MemoryReportRepository();
