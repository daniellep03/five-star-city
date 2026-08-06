import { randomUUID } from 'node:crypto';
import type { Favorite, Restaurant, SearchHistoryEntry } from '@five-star-city/shared';
import type {
  FavoriteRepository,
  InternalUser,
  SearchHistoryRepository,
  UserRepository,
} from './types.js';

/** In-memory repositories used when no DATABASE_URL is configured. */

export class MemoryUserRepository implements UserRepository {
  private byId = new Map<string, InternalUser>();
  private byEmail = new Map<string, InternalUser>();

  async create(email: string, displayName: string, passwordHash: string): Promise<InternalUser> {
    const user: InternalUser = {
      id: randomUUID(),
      email: email.toLowerCase(),
      displayName,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    this.byId.set(user.id, user);
    this.byEmail.set(user.email, user);
    return user;
  }

  async findByEmail(email: string): Promise<InternalUser | null> {
    return this.byEmail.get(email.toLowerCase()) ?? null;
  }

  async findById(id: string): Promise<InternalUser | null> {
    return this.byId.get(id) ?? null;
  }
}

export class MemoryFavoriteRepository implements FavoriteRepository {
  /** userId -> (restaurantId -> Favorite) */
  private store = new Map<string, Map<string, Favorite>>();

  private userMap(userId: string): Map<string, Favorite> {
    let map = this.store.get(userId);
    if (!map) {
      map = new Map();
      this.store.set(userId, map);
    }
    return map;
  }

  async list(userId: string): Promise<Favorite[]> {
    return [...this.userMap(userId).values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  async add(userId: string, restaurant: Restaurant, note: string | null): Promise<Favorite> {
    const map = this.userMap(userId);
    const existing = map.get(restaurant.id);
    if (existing) return existing;
    const favorite: Favorite = {
      id: randomUUID(),
      userId,
      restaurantId: restaurant.id,
      note,
      restaurant,
      createdAt: new Date().toISOString(),
    };
    map.set(restaurant.id, favorite);
    return favorite;
  }

  async remove(userId: string, restaurantId: string): Promise<boolean> {
    return this.userMap(userId).delete(restaurantId);
  }

  async updateNote(
    userId: string,
    restaurantId: string,
    note: string | null,
  ): Promise<Favorite | null> {
    const map = this.userMap(userId);
    const existing = map.get(restaurantId);
    if (!existing) return null;
    const updated = { ...existing, note };
    map.set(restaurantId, updated);
    return updated;
  }

  async exists(userId: string, restaurantId: string): Promise<boolean> {
    return this.userMap(userId).has(restaurantId);
  }
}

export class MemorySearchHistoryRepository implements SearchHistoryRepository {
  private store = new Map<string, SearchHistoryEntry[]>();

  async add(userId: string, query: string): Promise<SearchHistoryEntry> {
    const entry: SearchHistoryEntry = {
      id: randomUUID(),
      userId,
      query,
      createdAt: new Date().toISOString(),
    };
    const list = this.store.get(userId) ?? [];
    list.unshift(entry);
    this.store.set(userId, list.slice(0, 50));
    return entry;
  }

  async list(userId: string, limit: number): Promise<SearchHistoryEntry[]> {
    return (this.store.get(userId) ?? []).slice(0, limit);
  }
}
