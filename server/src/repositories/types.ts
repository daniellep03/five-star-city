import type { Favorite, Restaurant, SearchHistoryEntry } from '@five-star-city/shared';

/** User row including the password hash (never sent to clients). */
export interface InternalUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface UserRepository {
  create(email: string, displayName: string, passwordHash: string): Promise<InternalUser>;
  findByEmail(email: string): Promise<InternalUser | null>;
  findById(id: string): Promise<InternalUser | null>;
}

export interface FavoriteRepository {
  list(userId: string): Promise<Favorite[]>;
  add(userId: string, restaurant: Restaurant, note: string | null): Promise<Favorite>;
  remove(userId: string, restaurantId: string): Promise<boolean>;
  updateNote(userId: string, restaurantId: string, note: string | null): Promise<Favorite | null>;
  exists(userId: string, restaurantId: string): Promise<boolean>;
}

export interface SearchHistoryRepository {
  add(userId: string, query: string): Promise<SearchHistoryEntry>;
  list(userId: string, limit: number): Promise<SearchHistoryEntry[]>;
}
