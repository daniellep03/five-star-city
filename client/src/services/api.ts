import type {
  AuthResponse,
  Favorite,
  PriceLevel,
  Restaurant,
  RestaurantDetails,
  SearchHistoryEntry,
  SearchResponse,
  SortOption,
  User,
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
