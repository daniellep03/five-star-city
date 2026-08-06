import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type {
  Favorite,
  FavoriteCollection,
  InternalRatingSummary,
  Invitation,
  InvitationInput,
  JournalEntry,
  JournalEntryInput,
  PrivacySettings,
  PrivacySettingsUpdate,
  Report,
  ReportInput,
  ReportStatus,
  Restaurant,
  ReviewInput,
  SearchHistoryEntry,
  StarRating,
  UserReview,
} from '@five-star-city/shared';
import { DEFAULT_PRIVACY_SETTINGS } from '@five-star-city/shared';
import { secureToken } from '../utils/tokens.js';
import { computeExpiry, effectiveStatus } from './memory.js';
import type {
  BlockRepository,
  CollectionRepository,
  FavoriteRepository,
  InternalUser,
  InvitationRepository,
  JournalRepository,
  PrivacySettingsRepository,
  ReportRepository,
  ReviewRepository,
  SearchHistoryRepository,
  UserRepository,
} from './types.js';

/** Postgres-backed repositories used when DATABASE_URL is configured. */

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  created_at: Date;
}

function toUser(row: UserRow): InternalUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    passwordHash: row.password_hash,
    createdAt: row.created_at.toISOString(),
  };
}

export class PostgresUserRepository implements UserRepository {
  constructor(private readonly pool: pg.Pool) {}

  async create(email: string, displayName: string, passwordHash: string): Promise<InternalUser> {
    const id = randomUUID();
    const { rows } = await this.pool.query<UserRow>(
      `INSERT INTO users (id, email, display_name, password_hash)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [id, email.toLowerCase(), displayName, passwordHash],
    );
    return toUser(rows[0]);
  }

  async findByEmail(email: string): Promise<InternalUser | null> {
    const { rows } = await this.pool.query<UserRow>('SELECT * FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findById(id: string): Promise<InternalUser | null> {
    const { rows } = await this.pool.query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    // ON DELETE CASCADE on every owned table removes the user's data with them.
    const result = await this.pool.query('DELETE FROM users WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}

interface FavoriteRow {
  id: string;
  user_id: string;
  restaurant_id: string;
  note: string | null;
  restaurant: Restaurant;
  created_at: Date;
}

function toFavorite(row: FavoriteRow): Favorite {
  return {
    id: row.id,
    userId: row.user_id,
    restaurantId: row.restaurant_id,
    note: row.note,
    restaurant: row.restaurant,
    createdAt: row.created_at.toISOString(),
  };
}

export class PostgresFavoriteRepository implements FavoriteRepository {
  constructor(private readonly pool: pg.Pool) {}

  async list(userId: string): Promise<Favorite[]> {
    const { rows } = await this.pool.query<FavoriteRow>(
      'SELECT * FROM favorites WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return rows.map(toFavorite);
  }

  async add(userId: string, restaurant: Restaurant, note: string | null): Promise<Favorite> {
    const id = randomUUID();
    const { rows } = await this.pool.query<FavoriteRow>(
      `INSERT INTO favorites (id, user_id, restaurant_id, note, restaurant)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, restaurant_id)
       DO UPDATE SET note = COALESCE(EXCLUDED.note, favorites.note)
       RETURNING *`,
      [id, userId, restaurant.id, note, JSON.stringify(restaurant)],
    );
    return toFavorite(rows[0]);
  }

  async remove(userId: string, restaurantId: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND restaurant_id = $2',
      [userId, restaurantId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async updateNote(
    userId: string,
    restaurantId: string,
    note: string | null,
  ): Promise<Favorite | null> {
    const { rows } = await this.pool.query<FavoriteRow>(
      `UPDATE favorites SET note = $3
       WHERE user_id = $1 AND restaurant_id = $2 RETURNING *`,
      [userId, restaurantId, note],
    );
    return rows[0] ? toFavorite(rows[0]) : null;
  }

  async exists(userId: string, restaurantId: string): Promise<boolean> {
    const { rows } = await this.pool.query(
      'SELECT 1 FROM favorites WHERE user_id = $1 AND restaurant_id = $2',
      [userId, restaurantId],
    );
    return rows.length > 0;
  }

  async clear(userId: string): Promise<number> {
    const result = await this.pool.query('DELETE FROM favorites WHERE user_id = $1', [userId]);
    return result.rowCount ?? 0;
  }
}

interface HistoryRow {
  id: string;
  user_id: string;
  query: string;
  created_at: Date;
}

export class PostgresSearchHistoryRepository implements SearchHistoryRepository {
  constructor(private readonly pool: pg.Pool) {}

  async add(userId: string, query: string): Promise<SearchHistoryEntry> {
    const id = randomUUID();
    const { rows } = await this.pool.query<HistoryRow>(
      'INSERT INTO search_history (id, user_id, query) VALUES ($1, $2, $3) RETURNING *',
      [id, userId, query],
    );
    const row = rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      query: row.query,
      createdAt: row.created_at.toISOString(),
    };
  }

  async list(userId: string, limit: number): Promise<SearchHistoryEntry[]> {
    const { rows } = await this.pool.query<HistoryRow>(
      'SELECT * FROM search_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
      [userId, limit],
    );
    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      query: row.query,
      createdAt: row.created_at.toISOString(),
    }));
  }

  async clear(userId: string): Promise<number> {
    const result = await this.pool.query('DELETE FROM search_history WHERE user_id = $1', [userId]);
    return result.rowCount ?? 0;
  }
}

interface PrivacyRow {
  user_id: string;
  journal_visibility: string;
  favorites_visibility: string;
  allow_invitations: boolean;
  allow_friend_requests: boolean;
  allow_email_discovery: boolean;
  allow_badge_sharing: boolean;
  search_history_enabled: boolean;
  updated_at: Date;
}

function toPrivacy(row: PrivacyRow): PrivacySettings {
  return {
    userId: row.user_id,
    journalVisibility: 'only_me',
    favoritesVisibility: 'private',
    allowInvitations: row.allow_invitations,
    allowFriendRequests: row.allow_friend_requests,
    allowEmailDiscovery: row.allow_email_discovery,
    allowBadgeSharing: row.allow_badge_sharing,
    searchHistoryEnabled: row.search_history_enabled,
    updatedAt: row.updated_at.toISOString(),
  };
}

export class PostgresPrivacySettingsRepository implements PrivacySettingsRepository {
  constructor(private readonly pool: pg.Pool) {}

  async get(userId: string): Promise<PrivacySettings> {
    // Lazily create the safe-default row on first access (idempotent).
    const { rows } = await this.pool.query<PrivacyRow>(
      `INSERT INTO privacy_settings (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET user_id = privacy_settings.user_id
       RETURNING *`,
      [userId],
    );
    return toPrivacy(rows[0]);
  }

  async update(userId: string, patch: PrivacySettingsUpdate): Promise<PrivacySettings> {
    await this.get(userId); // ensure a row exists
    const current = await this.get(userId);
    // Merge only the mutable subset; visibility columns are never written, so the
    // journal cannot be made public and favorites cannot be made non-private.
    const next = {
      allowInvitations: patch.allowInvitations ?? current.allowInvitations,
      allowFriendRequests: patch.allowFriendRequests ?? current.allowFriendRequests,
      allowEmailDiscovery: patch.allowEmailDiscovery ?? current.allowEmailDiscovery,
      allowBadgeSharing: patch.allowBadgeSharing ?? current.allowBadgeSharing,
      searchHistoryEnabled: patch.searchHistoryEnabled ?? current.searchHistoryEnabled,
    };
    const { rows } = await this.pool.query<PrivacyRow>(
      `UPDATE privacy_settings SET
         allow_invitations = $2,
         allow_friend_requests = $3,
         allow_email_discovery = $4,
         allow_badge_sharing = $5,
         search_history_enabled = $6,
         updated_at = now()
       WHERE user_id = $1 RETURNING *`,
      [
        userId,
        next.allowInvitations,
        next.allowFriendRequests,
        next.allowEmailDiscovery,
        next.allowBadgeSharing,
        next.searchHistoryEnabled,
      ],
    );
    return toPrivacy(rows[0]);
  }

  async delete(userId: string): Promise<void> {
    await this.pool.query('DELETE FROM privacy_settings WHERE user_id = $1', [userId]);
  }
}

interface CollectionRow {
  id: string;
  user_id: string;
  name: string;
  created_at: Date;
}

export class PostgresCollectionRepository implements CollectionRepository {
  constructor(private readonly pool: pg.Pool) {}

  private async members(collectionId: string): Promise<string[]> {
    const { rows } = await this.pool.query<{ restaurant_id: string }>(
      'SELECT restaurant_id FROM collection_restaurants WHERE collection_id = $1 ORDER BY added_at',
      [collectionId],
    );
    return rows.map((r) => r.restaurant_id);
  }

  private async toDto(row: CollectionRow): Promise<FavoriteCollection> {
    return {
      id: row.id,
      userId: row.user_id,
      name: row.name,
      restaurantIds: await this.members(row.id),
      createdAt: row.created_at.toISOString(),
    };
  }

  async list(userId: string): Promise<FavoriteCollection[]> {
    const { rows } = await this.pool.query<CollectionRow>(
      'SELECT * FROM favorite_collections WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return Promise.all(rows.map((r) => this.toDto(r)));
  }

  /** Scoped by user_id so an id belonging to another user simply returns null. */
  async get(userId: string, collectionId: string): Promise<FavoriteCollection | null> {
    const { rows } = await this.pool.query<CollectionRow>(
      'SELECT * FROM favorite_collections WHERE id = $1 AND user_id = $2',
      [collectionId, userId],
    );
    return rows[0] ? this.toDto(rows[0]) : null;
  }

  async create(userId: string, name: string): Promise<FavoriteCollection> {
    const id = randomUUID();
    const { rows } = await this.pool.query<CollectionRow>(
      'INSERT INTO favorite_collections (id, user_id, name) VALUES ($1, $2, $3) RETURNING *',
      [id, userId, name],
    );
    return this.toDto(rows[0]);
  }

  async rename(
    userId: string,
    collectionId: string,
    name: string,
  ): Promise<FavoriteCollection | null> {
    const { rows } = await this.pool.query<CollectionRow>(
      'UPDATE favorite_collections SET name = $3 WHERE id = $1 AND user_id = $2 RETURNING *',
      [collectionId, userId, name],
    );
    return rows[0] ? this.toDto(rows[0]) : null;
  }

  async remove(userId: string, collectionId: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM favorite_collections WHERE id = $1 AND user_id = $2',
      [collectionId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async addRestaurant(
    userId: string,
    collectionId: string,
    restaurantId: string,
  ): Promise<FavoriteCollection | null> {
    const owned = await this.get(userId, collectionId);
    if (!owned) return null; // ownership verified before any write
    await this.pool.query(
      `INSERT INTO collection_restaurants (collection_id, restaurant_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [collectionId, restaurantId],
    );
    return this.get(userId, collectionId);
  }

  async removeRestaurant(
    userId: string,
    collectionId: string,
    restaurantId: string,
  ): Promise<FavoriteCollection | null> {
    const owned = await this.get(userId, collectionId);
    if (!owned) return null;
    await this.pool.query(
      'DELETE FROM collection_restaurants WHERE collection_id = $1 AND restaurant_id = $2',
      [collectionId, restaurantId],
    );
    return this.get(userId, collectionId);
  }

  async clear(userId: string): Promise<number> {
    // collection_restaurants rows cascade from favorite_collections.
    const result = await this.pool.query('DELETE FROM favorite_collections WHERE user_id = $1', [
      userId,
    ]);
    return result.rowCount ?? 0;
  }
}

interface ReviewRow {
  id: string;
  restaurant_id: string;
  reviewer_id: string;
  author_name: string;
  title: string;
  body: string;
  overall_rating: number;
  food_rating: number | null;
  service_rating: number | null;
  atmosphere_rating: number | null;
  value_rating: number | null;
  photos: string[];
  created_at: Date;
  updated_at: Date;
}

function toReview(row: ReviewRow): UserReview {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    reviewerId: row.reviewer_id,
    authorName: row.author_name,
    title: row.title,
    body: row.body,
    overallRating: row.overall_rating as StarRating,
    foodRating: (row.food_rating as StarRating | null) ?? null,
    serviceRating: (row.service_rating as StarRating | null) ?? null,
    atmosphereRating: (row.atmosphere_rating as StarRating | null) ?? null,
    valueRating: (row.value_rating as StarRating | null) ?? null,
    photoUrls: Array.isArray(row.photos) ? row.photos : [],
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export class PostgresReviewRepository implements ReviewRepository {
  constructor(private readonly pool: pg.Pool) {}

  async listForRestaurant(restaurantId: string): Promise<UserReview[]> {
    const { rows } = await this.pool.query<ReviewRow>(
      'SELECT * FROM user_reviews WHERE restaurant_id = $1 ORDER BY created_at DESC',
      [restaurantId],
    );
    return rows.map(toReview);
  }

  async summaryForRestaurant(restaurantId: string): Promise<InternalRatingSummary> {
    const { rows } = await this.pool.query<{ avg: string | null; count: string }>(
      'SELECT AVG(overall_rating)::numeric AS avg, COUNT(*)::int AS count FROM user_reviews WHERE restaurant_id = $1',
      [restaurantId],
    );
    const count = Number(rows[0].count);
    const avg = rows[0].avg === null ? null : Math.round(Number(rows[0].avg) * 10) / 10;
    return { average: count === 0 ? null : avg, count, source: 'five_star_city' };
  }

  async getById(reviewId: string): Promise<UserReview | null> {
    const { rows } = await this.pool.query<ReviewRow>('SELECT * FROM user_reviews WHERE id = $1', [
      reviewId,
    ]);
    return rows[0] ? toReview(rows[0]) : null;
  }

  async getOwn(reviewerId: string, restaurantId: string): Promise<UserReview | null> {
    const { rows } = await this.pool.query<ReviewRow>(
      'SELECT * FROM user_reviews WHERE reviewer_id = $1 AND restaurant_id = $2',
      [reviewerId, restaurantId],
    );
    return rows[0] ? toReview(rows[0]) : null;
  }

  async create(
    reviewerId: string,
    authorName: string,
    restaurantId: string,
    input: ReviewInput,
  ): Promise<UserReview> {
    const id = randomUUID();
    const { rows } = await this.pool.query<ReviewRow>(
      `INSERT INTO user_reviews
         (id, restaurant_id, reviewer_id, author_name, title, body,
          overall_rating, food_rating, service_rating, atmosphere_rating, value_rating, photos)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (reviewer_id, restaurant_id) DO UPDATE SET
         title = EXCLUDED.title, body = EXCLUDED.body,
         overall_rating = EXCLUDED.overall_rating, food_rating = EXCLUDED.food_rating,
         service_rating = EXCLUDED.service_rating, atmosphere_rating = EXCLUDED.atmosphere_rating,
         value_rating = EXCLUDED.value_rating, photos = EXCLUDED.photos, updated_at = now()
       RETURNING *`,
      [
        id,
        restaurantId,
        reviewerId,
        authorName,
        input.title,
        input.body,
        input.overallRating,
        input.foodRating ?? null,
        input.serviceRating ?? null,
        input.atmosphereRating ?? null,
        input.valueRating ?? null,
        JSON.stringify(input.photoUrls ?? []),
      ],
    );
    return toReview(rows[0]);
  }

  async update(
    reviewerId: string,
    reviewId: string,
    input: ReviewInput,
  ): Promise<UserReview | null> {
    // WHERE clause enforces ownership: another user's id updates zero rows.
    const { rows } = await this.pool.query<ReviewRow>(
      `UPDATE user_reviews SET
         title = $3, body = $4, overall_rating = $5, food_rating = $6,
         service_rating = $7, atmosphere_rating = $8, value_rating = $9,
         photos = $10, updated_at = now()
       WHERE id = $1 AND reviewer_id = $2 RETURNING *`,
      [
        reviewId,
        reviewerId,
        input.title,
        input.body,
        input.overallRating,
        input.foodRating ?? null,
        input.serviceRating ?? null,
        input.atmosphereRating ?? null,
        input.valueRating ?? null,
        JSON.stringify(input.photoUrls ?? []),
      ],
    );
    return rows[0] ? toReview(rows[0]) : null;
  }

  async remove(reviewerId: string, reviewId: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM user_reviews WHERE id = $1 AND reviewer_id = $2',
      [reviewId, reviewerId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async listForReviewer(reviewerId: string): Promise<UserReview[]> {
    const { rows } = await this.pool.query<ReviewRow>(
      'SELECT * FROM user_reviews WHERE reviewer_id = $1 ORDER BY created_at DESC',
      [reviewerId],
    );
    return rows.map(toReview);
  }

  async clearForReviewer(reviewerId: string): Promise<number> {
    const result = await this.pool.query('DELETE FROM user_reviews WHERE reviewer_id = $1', [
      reviewerId,
    ]);
    return result.rowCount ?? 0;
  }
}

interface JournalRow {
  id: string;
  owner_id: string;
  restaurant_id: string;
  restaurant_name: string;
  personal_rating: number | null;
  private_notes: string | null;
  favorite_dishes: string[];
  photos: string[];
  visited_date: string | null; // selected via to_char → 'YYYY-MM-DD'
  memories: string | null;
  tags: string[];
  would_return: boolean | null;
  price_notes: string | null;
  atmosphere_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

function toJournalEntry(row: JournalRow): JournalEntry {
  return {
    id: row.id,
    ownerId: row.owner_id,
    restaurantId: row.restaurant_id,
    restaurantName: row.restaurant_name,
    personalRating: (row.personal_rating as StarRating | null) ?? null,
    privateNotes: row.private_notes,
    favoriteDishes: Array.isArray(row.favorite_dishes) ? row.favorite_dishes : [],
    photoUrls: Array.isArray(row.photos) ? row.photos : [],
    visitedDate: row.visited_date,
    memories: row.memories,
    tags: Array.isArray(row.tags) ? row.tags : [],
    wouldReturn: row.would_return,
    priceNotes: row.price_notes,
    atmosphereNotes: row.atmosphere_notes,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

// visited_date is a DATE; select it as text to avoid any timezone shifting.
const JOURNAL_COLUMNS = `id, owner_id, restaurant_id, restaurant_name, personal_rating,
  private_notes, favorite_dishes, photos, to_char(visited_date, 'YYYY-MM-DD') AS visited_date,
  memories, tags, would_return, price_notes, atmosphere_notes, created_at, updated_at`;

export class PostgresJournalRepository implements JournalRepository {
  constructor(private readonly pool: pg.Pool) {}

  async list(ownerId: string): Promise<JournalEntry[]> {
    const { rows } = await this.pool.query<JournalRow>(
      `SELECT ${JOURNAL_COLUMNS} FROM dining_journal
       WHERE owner_id = $1 ORDER BY visited_date DESC NULLS LAST, created_at DESC`,
      [ownerId],
    );
    return rows.map(toJournalEntry);
  }

  async get(ownerId: string, entryId: string): Promise<JournalEntry | null> {
    const { rows } = await this.pool.query<JournalRow>(
      `SELECT ${JOURNAL_COLUMNS} FROM dining_journal WHERE id = $1 AND owner_id = $2`,
      [entryId, ownerId],
    );
    return rows[0] ? toJournalEntry(rows[0]) : null;
  }

  async create(ownerId: string, input: JournalEntryInput): Promise<JournalEntry> {
    const id = randomUUID();
    const { rows } = await this.pool.query<JournalRow>(
      `INSERT INTO dining_journal
        (id, owner_id, restaurant_id, restaurant_name, personal_rating, private_notes,
         favorite_dishes, photos, visited_date, memories, tags, would_return,
         price_notes, atmosphere_notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING ${JOURNAL_COLUMNS}`,
      [
        id,
        ownerId,
        input.restaurantId,
        input.restaurantName,
        input.personalRating ?? null,
        input.privateNotes ?? null,
        JSON.stringify(input.favoriteDishes ?? []),
        JSON.stringify(input.photoUrls ?? []),
        input.visitedDate ?? null,
        input.memories ?? null,
        JSON.stringify(input.tags ?? []),
        input.wouldReturn ?? null,
        input.priceNotes ?? null,
        input.atmosphereNotes ?? null,
      ],
    );
    return toJournalEntry(rows[0]);
  }

  async update(
    ownerId: string,
    entryId: string,
    input: JournalEntryInput,
  ): Promise<JournalEntry | null> {
    // owner_id in the WHERE clause enforces ownership (updates 0 rows otherwise).
    const { rows } = await this.pool.query<JournalRow>(
      `UPDATE dining_journal SET
         personal_rating = $3, private_notes = $4, favorite_dishes = $5, photos = $6,
         visited_date = $7, memories = $8, tags = $9, would_return = $10,
         price_notes = $11, atmosphere_notes = $12, updated_at = now()
       WHERE id = $1 AND owner_id = $2
       RETURNING ${JOURNAL_COLUMNS}`,
      [
        entryId,
        ownerId,
        input.personalRating ?? null,
        input.privateNotes ?? null,
        JSON.stringify(input.favoriteDishes ?? []),
        JSON.stringify(input.photoUrls ?? []),
        input.visitedDate ?? null,
        input.memories ?? null,
        JSON.stringify(input.tags ?? []),
        input.wouldReturn ?? null,
        input.priceNotes ?? null,
        input.atmosphereNotes ?? null,
      ],
    );
    return rows[0] ? toJournalEntry(rows[0]) : null;
  }

  async remove(ownerId: string, entryId: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM dining_journal WHERE id = $1 AND owner_id = $2',
      [entryId, ownerId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async clear(ownerId: string): Promise<number> {
    const result = await this.pool.query('DELETE FROM dining_journal WHERE owner_id = $1', [
      ownerId,
    ]);
    return result.rowCount ?? 0;
  }
}

interface InvitationRow {
  id: string;
  inviter_id: string;
  inviter_name: string;
  restaurant_id: string;
  restaurant_name: string;
  planned_date: string; // via to_char
  planned_time: string | null;
  message: string | null;
  token: string;
  invitee_emails: string[];
  status: 'active' | 'cancelled' | 'expired';
  expires_at: Date;
  created_at: Date;
}

function toInvitation(row: InvitationRow): Invitation {
  const inv: Invitation = {
    id: row.id,
    inviterId: row.inviter_id,
    inviterName: row.inviter_name,
    restaurantId: row.restaurant_id,
    restaurantName: row.restaurant_name,
    plannedDate: row.planned_date,
    plannedTime: row.planned_time,
    message: row.message,
    token: row.token,
    inviteeEmails: Array.isArray(row.invitee_emails) ? row.invitee_emails : [],
    status: row.status,
    expiresAt: row.expires_at.toISOString(),
    createdAt: row.created_at.toISOString(),
  };
  return { ...inv, status: effectiveStatus(inv) };
}

const INVITATION_COLUMNS = `id, inviter_id, inviter_name, restaurant_id, restaurant_name,
  to_char(planned_date, 'YYYY-MM-DD') AS planned_date, planned_time, message, token,
  invitee_emails, status, expires_at, created_at`;

export class PostgresInvitationRepository implements InvitationRepository {
  constructor(private readonly pool: pg.Pool) {}

  async create(
    inviterId: string,
    inviterName: string,
    input: InvitationInput,
  ): Promise<Invitation> {
    const id = randomUUID();
    const emails = input.inviteeEmails.map((e) => e.toLowerCase());
    const { rows } = await this.pool.query<InvitationRow>(
      `INSERT INTO restaurant_invitations
        (id, inviter_id, inviter_name, restaurant_id, restaurant_name, planned_date,
         planned_time, message, token, invitee_emails, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING ${INVITATION_COLUMNS}`,
      [
        id,
        inviterId,
        inviterName,
        input.restaurantId,
        input.restaurantName,
        input.plannedDate,
        input.plannedTime ?? null,
        input.message ?? null,
        secureToken(),
        JSON.stringify(emails),
        computeExpiry(input.plannedDate),
      ],
    );
    return toInvitation(rows[0]);
  }

  async listForUser(userId: string, email: string): Promise<Invitation[]> {
    const { rows } = await this.pool.query<InvitationRow>(
      `SELECT ${INVITATION_COLUMNS} FROM restaurant_invitations
       WHERE inviter_id = $1 OR invitee_emails ? $2
       ORDER BY created_at DESC`,
      [userId, email.toLowerCase()],
    );
    return rows.map(toInvitation);
  }

  async getByToken(token: string): Promise<Invitation | null> {
    const { rows } = await this.pool.query<InvitationRow>(
      `SELECT ${INVITATION_COLUMNS} FROM restaurant_invitations WHERE token = $1`,
      [token],
    );
    return rows[0] ? toInvitation(rows[0]) : null;
  }

  async getOwn(inviterId: string, invitationId: string): Promise<Invitation | null> {
    const { rows } = await this.pool.query<InvitationRow>(
      `SELECT ${INVITATION_COLUMNS} FROM restaurant_invitations WHERE id = $1 AND inviter_id = $2`,
      [invitationId, inviterId],
    );
    return rows[0] ? toInvitation(rows[0]) : null;
  }

  async cancel(inviterId: string, invitationId: string): Promise<Invitation | null> {
    const { rows } = await this.pool.query<InvitationRow>(
      `UPDATE restaurant_invitations SET status = 'cancelled'
       WHERE id = $1 AND inviter_id = $2 RETURNING ${INVITATION_COLUMNS}`,
      [invitationId, inviterId],
    );
    return rows[0] ? toInvitation(rows[0]) : null;
  }

  async clearForInviter(inviterId: string): Promise<number> {
    const result = await this.pool.query(
      'DELETE FROM restaurant_invitations WHERE inviter_id = $1',
      [inviterId],
    );
    return result.rowCount ?? 0;
  }
}

export class PostgresBlockRepository implements BlockRepository {
  constructor(private readonly pool: pg.Pool) {}

  async block(blockerId: string, blockedId: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO blocked_users (blocker_id, blocked_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [blockerId, blockedId],
    );
  }

  async unblock(blockerId: string, blockedId: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2',
      [blockerId, blockedId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const { rows } = await this.pool.query(
      'SELECT 1 FROM blocked_users WHERE blocker_id = $1 AND blocked_id = $2',
      [blockerId, blockedId],
    );
    return rows.length > 0;
  }

  async listBlocked(blockerId: string): Promise<string[]> {
    const { rows } = await this.pool.query<{ blocked_id: string }>(
      'SELECT blocked_id FROM blocked_users WHERE blocker_id = $1',
      [blockerId],
    );
    return rows.map((r) => r.blocked_id);
  }

  async clearForUser(userId: string): Promise<number> {
    const result = await this.pool.query(
      'DELETE FROM blocked_users WHERE blocker_id = $1 OR blocked_id = $1',
      [userId],
    );
    return result.rowCount ?? 0;
  }
}

interface ReportRow {
  id: string;
  reporter_id: string;
  target_type: 'user' | 'review' | 'photo';
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: Date;
}

function toReport(row: ReportRow): Report {
  return {
    id: row.id,
    reporterId: row.reporter_id,
    targetType: row.target_type,
    targetId: row.target_id,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

export class PostgresReportRepository implements ReportRepository {
  constructor(private readonly pool: pg.Pool) {}

  async create(reporterId: string, input: ReportInput): Promise<Report> {
    const id = randomUUID();
    const { rows } = await this.pool.query<ReportRow>(
      `INSERT INTO reports (id, reporter_id, target_type, target_id, reason)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [id, reporterId, input.targetType, input.targetId, input.reason],
    );
    return toReport(rows[0]);
  }

  async listByStatus(status: ReportStatus | 'all'): Promise<Report[]> {
    const { rows } =
      status === 'all'
        ? await this.pool.query<ReportRow>('SELECT * FROM reports ORDER BY created_at DESC')
        : await this.pool.query<ReportRow>(
            'SELECT * FROM reports WHERE status = $1 ORDER BY created_at DESC',
            [status],
          );
    return rows.map(toReport);
  }

  async updateStatus(reportId: string, status: ReportStatus): Promise<Report | null> {
    const { rows } = await this.pool.query<ReportRow>(
      'UPDATE reports SET status = $2 WHERE id = $1 RETURNING *',
      [reportId, status],
    );
    return rows[0] ? toReport(rows[0]) : null;
  }
}
