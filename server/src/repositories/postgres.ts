import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { Favorite, Restaurant, SearchHistoryEntry } from '@five-star-city/shared';
import type {
  FavoriteRepository,
  InternalUser,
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
}
