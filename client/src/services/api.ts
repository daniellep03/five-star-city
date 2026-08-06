import type {
  AccountExport,
  AuthResponse,
  Favorite,
  FavoriteCollection,
  Badge,
  BadgeShareCard,
  Invitation,
  InvitationInput,
  JournalEntry,
  Passport,
  JournalEntryInput,
  JournalExport,
  PriceLevel,
  SharePayload,
  PrivacySettings,
  PrivacySettingsUpdate,
  Restaurant,
  RestaurantDetails,
  RestaurantReviewsResponse,
  ReviewInput,
  SearchHistoryEntry,
  SearchResponse,
  SortOption,
  User,
  UserReview,
} from '@five-star-city/shared';
import { getToken } from './authToken';

/**
 * ============================================================================
 * ENTERPRISE INTEGRATION PATTERN: MESSAGE CHANNEL
 * ============================================================================
 * The single client end of the HTTP channel between the React frontend and the
 * Express backend. Every request/response flows through `request()`; no
 * component calls `fetch` directly, and the bearer token is attached in one
 * place. The API key never leaves the server — the browser only talks to /api.
 * ============================================================================
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export interface SearchQuery {
  city?: string;
  latitude?: number;
  longitude?: number;
  name?: string;
  cuisine?: string;
  minimumRating?: number;
  maximumRating?: number;
  minimumReviews?: number;
  price?: PriceLevel;
  openNow?: boolean;
  sort?: SortOption;
  page?: number;
}

export type SearchResult = SearchResponse & { route?: string };

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (response.status === 204) return undefined as T;

  if (!response.ok) {
    let code = 'error';
    let message = `Request failed (${response.status})`;
    try {
      const errorBody = (await response.json()) as { error?: string; message?: string };
      code = errorBody.error ?? code;
      message = errorBody.message ?? message;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiRequestError(response.status, code, message);
  }

  return response.json() as Promise<T>;
}

function toQueryString(query: SearchQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '' || value === null) continue;
    params.set(key, String(value));
  }
  return params.toString();
}

/* ---- Restaurants ---- */
export function searchRestaurants(query: SearchQuery, signal?: AbortSignal): Promise<SearchResult> {
  return request<SearchResult>(`/restaurants/search?${toQueryString(query)}`, { signal });
}

export function getRestaurant(id: string, signal?: AbortSignal): Promise<RestaurantDetails> {
  return request<RestaurantDetails>(`/restaurants/${encodeURIComponent(id)}`, { signal });
}

/* ---- Internal (Five-Star City) reviews — kept separate from external ---- */
export function getRestaurantReviews(
  id: string,
  signal?: AbortSignal,
): Promise<RestaurantReviewsResponse> {
  return request<RestaurantReviewsResponse>(`/restaurants/${encodeURIComponent(id)}/reviews`, {
    signal,
  });
}

export function createReview(restaurantId: string, input: ReviewInput): Promise<UserReview> {
  return request<UserReview>('/reviews', { method: 'POST', body: { restaurantId, ...input } });
}

export function updateReview(reviewId: string, input: ReviewInput): Promise<UserReview> {
  return request<UserReview>(`/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PATCH',
    body: input,
  });
}

export function deleteReview(reviewId: string): Promise<void> {
  return request<void>(`/reviews/${encodeURIComponent(reviewId)}`, { method: 'DELETE' });
}

/* ---- Private Dining Journal (owner-only) ---- */
export function listJournal(): Promise<JournalEntry[]> {
  return request<JournalEntry[]>('/journal');
}

export function createJournalEntry(input: JournalEntryInput): Promise<JournalEntry> {
  return request<JournalEntry>('/journal', { method: 'POST', body: input });
}

export function updateJournalEntry(
  entryId: string,
  input: JournalEntryInput,
): Promise<JournalEntry> {
  return request<JournalEntry>(`/journal/${encodeURIComponent(entryId)}`, {
    method: 'PATCH',
    body: input,
  });
}

export function deleteJournalEntry(entryId: string): Promise<void> {
  return request<void>(`/journal/${encodeURIComponent(entryId)}`, { method: 'DELETE' });
}

export function clearJournal(): Promise<{ removed: number }> {
  return request<{ removed: number }>('/journal', { method: 'DELETE' });
}

export function exportJournal(): Promise<JournalExport> {
  return request<JournalExport>('/journal/export');
}

/* ---- Safe sharing (public info only) ---- */
export function getSharePayload(restaurantId: string): Promise<SharePayload> {
  return request<SharePayload>(`/restaurants/${encodeURIComponent(restaurantId)}/share`, {
    method: 'POST',
  });
}

/* ---- Private meetup invitations ---- */
export function listInvitations(): Promise<Invitation[]> {
  return request<Invitation[]>('/invitations');
}

export function createInvitation(input: InvitationInput): Promise<Invitation> {
  return request<Invitation>('/invitations', { method: 'POST', body: input });
}

export function getInvitationByToken(token: string): Promise<Invitation> {
  return request<Invitation>(`/invitations/token/${encodeURIComponent(token)}`);
}

export function cancelInvitation(id: string): Promise<Invitation> {
  return request<Invitation>(`/invitations/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/* ---- Badges & Passport ---- */
export function listBadgeCatalog(): Promise<Badge[]> {
  return request<Badge[]>('/badges');
}

export function listMyBadges(): Promise<Badge[]> {
  return request<Badge[]>('/me/badges');
}

export function getPassport(): Promise<Passport> {
  return request<Passport>('/me/passport');
}

export function shareBadge(badgeId: string): Promise<BadgeShareCard> {
  return request<BadgeShareCard>(`/badges/${encodeURIComponent(badgeId)}/share`, { method: 'POST' });
}

/* ---- Safety: block / report ---- */
export function blockUser(userId: string): Promise<void> {
  return request<void>(`/users/${encodeURIComponent(userId)}/block`, { method: 'POST' });
}

export function unblockUser(userId: string): Promise<void> {
  return request<void>(`/users/${encodeURIComponent(userId)}/block`, { method: 'DELETE' });
}

export function reportContent(
  targetType: 'user' | 'review' | 'photo',
  targetId: string,
  reason: string,
): Promise<unknown> {
  return request('/reports', { method: 'POST', body: { targetType, targetId, reason } });
}

/* ---- Account: export + delete ---- */
export function exportAccount(): Promise<AccountExport> {
  return request<AccountExport>('/me/export');
}

export function deleteAccount(): Promise<void> {
  return request<void>('/me/account', { method: 'DELETE' });
}

/* ---- Auth ---- */
export function register(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, displayName },
  });
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } });
}

export function getMe(): Promise<User> {
  return request<User>('/auth/me');
}

/* ---- Favorites ---- */
export function listFavorites(): Promise<Favorite[]> {
  return request<Favorite[]>('/favorites');
}

export function addFavorite(restaurant: Restaurant, note: string | null): Promise<Favorite> {
  return request<Favorite>('/favorites', { method: 'POST', body: { restaurant, note } });
}

export function removeFavorite(restaurantId: string): Promise<void> {
  return request<void>(`/favorites/${encodeURIComponent(restaurantId)}`, { method: 'DELETE' });
}

export function updateFavoriteNote(restaurantId: string, note: string | null): Promise<Favorite> {
  return request<Favorite>(`/favorites/${encodeURIComponent(restaurantId)}`, {
    method: 'PATCH',
    body: { note },
  });
}

/* ---- Search history ---- */
export function listSearchHistory(): Promise<SearchHistoryEntry[]> {
  return request<SearchHistoryEntry[]>('/search-history');
}

export function clearSearchHistory(): Promise<{ removed: number }> {
  return request<{ removed: number }>('/me/search-history', { method: 'DELETE' });
}

/* ---- Privacy settings ---- */
export function getPrivacySettings(): Promise<PrivacySettings> {
  return request<PrivacySettings>('/privacy-settings');
}

export function updatePrivacySettings(patch: PrivacySettingsUpdate): Promise<PrivacySettings> {
  return request<PrivacySettings>('/privacy-settings', { method: 'PATCH', body: patch });
}

/* ---- Private favorite collections ---- */
export function listCollections(): Promise<FavoriteCollection[]> {
  return request<FavoriteCollection[]>('/collections');
}

export function createCollection(name: string): Promise<FavoriteCollection> {
  return request<FavoriteCollection>('/collections', { method: 'POST', body: { name } });
}

export function renameCollection(id: string, name: string): Promise<FavoriteCollection> {
  return request<FavoriteCollection>(`/collections/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { name },
  });
}

export function deleteCollection(id: string): Promise<void> {
  return request<void>(`/collections/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function addRestaurantToCollection(
  id: string,
  restaurantId: string,
): Promise<FavoriteCollection> {
  return request<FavoriteCollection>(`/collections/${encodeURIComponent(id)}/restaurants`, {
    method: 'POST',
    body: { restaurantId },
  });
}

export function removeRestaurantFromCollection(
  id: string,
  restaurantId: string,
): Promise<FavoriteCollection> {
  return request<FavoriteCollection>(
    `/collections/${encodeURIComponent(id)}/restaurants/${encodeURIComponent(restaurantId)}`,
    { method: 'DELETE' },
  );
}
