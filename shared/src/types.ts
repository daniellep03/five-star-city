/**
 * Domain types shared between the Express backend and the React frontend.
 *
 * These are the single source of truth for the API contract. If the shape of a
 * restaurant, review, or search response changes, it changes here once.
 */

/** Price level, 1 (cheapest) to 4 (most expensive). */
export type PriceLevel = 1 | 2 | 3 | 4;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Sorting strategies exposed to the user (implemented via the Strategy pattern). */
export type SortOption = 'rating' | 'reviews' | 'nearest' | 'price' | 'best';

/**
 * Where a piece of "popularity" / menu data came from. Used to LABEL data
 * honestly in the UI so estimated or demo data is never shown as verified.
 */
export type DataSource =
  | 'provider_verified' // API explicitly says "most ordered"
  | 'provider_popular' // API-provided popular dishes
  | 'review_mentions' // frequently mentioned in available reviews
  | 'restaurant_featured' // restaurant-provided featured items
  | 'sample_demo'; // clearly-labeled demo data during development

/** Human-readable label for each data source, shown in the UI. */
export const DATA_SOURCE_LABELS: Record<DataSource, string> = {
  provider_verified: 'Most ordered (verified)',
  provider_popular: 'Popular dish (provider)',
  review_mentions: 'Frequently mentioned in available reviews',
  restaurant_featured: 'Featured by the restaurant',
  sample_demo: 'Sample data (demo)',
};

/** Summary card shown in search results and on the map. */
export interface Restaurant {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  /** Star rating, 0.0–5.0. */
  rating: number;
  reviewCount: number;
  cuisines: string[];
  priceLevel: PriceLevel | null;
  photoUrl: string | null;
  isOpenNow: boolean | null;
  /** Straight-line distance from the search center, when known. */
  distanceMeters: number | null;
  /** Which provider produced this record (e.g. "mock", "yelp"). */
  provider: string;
}

export interface OpeningHours {
  /** 0 = Sunday … 6 = Saturday. */
  day: number;
  opens: string; // "09:00"
  closes: string; // "22:00"
}

export interface Review {
  id: string;
  author: string; // display name or "Anonymous"
  rating: number; // 0.0–5.0
  text: string;
  date: string; // ISO 8601
  source: string; // provider label, e.g. "Yelp"
  sourceUrl: string | null; // link to the original review when required
}

export type DietaryTag = 'vegetarian' | 'vegan' | 'gluten-free' | 'spicy';

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number | null;
  dietaryTags: DietaryTag[];
}

export interface MenuCategory {
  name: string;
  items: MenuItem[];
}

export interface Menu {
  categories: MenuCategory[];
  menuUrl: string | null;
  /** Labels whether this menu is real or demo data. */
  source: DataSource;
}

/** A "Popular Picks" entry. Its `source` field is always shown to the user. */
export interface PopularItem {
  name: string;
  description: string | null;
  price: number | null;
  photoUrl: string | null;
  source: DataSource;
  /** How many reviews mentioned the item, when `source` is `review_mentions`. */
  mentionCount: number | null;
  dietaryTags: DietaryTag[];
}

/** Full details for a single restaurant. */
export interface RestaurantDetails extends Restaurant {
  phone: string | null;
  website: string | null;
  menuUrl: string | null;
  photos: string[];
  hours: OpeningHours[];
  reviews: Review[];
  menu: Menu | null;
  popularItems: PopularItem[];
}

/** Parsed, validated search parameters. */
export interface SearchParams {
  city?: string;
  latitude?: number;
  longitude?: number;
  name?: string;
  cuisine?: string;
  minimumRating: number; // default 4.5
  maximumRating: number; // default 5.0
  minimumReviews: number; // default 20
  price?: PriceLevel;
  openNow?: boolean;
  sort: SortOption; // default "best"
  page: number; // default 1
}

export interface SearchResponse {
  results: Restaurant[];
  total: number;
  page: number;
  pageSize: number;
  center: Coordinates | null;
  query: Partial<SearchParams>;
  correlationId: string;
}

export interface ApiError {
  error: string;
  message: string;
  correlationId: string;
}

/** Default filters, per the assignment brief. */
export const DEFAULT_FILTERS = {
  minimumRating: 4.5,
  maximumRating: 5.0,
  minimumReviews: 20,
  sort: 'best' as SortOption,
  page: 1,
} satisfies Partial<SearchParams>;

/* ------------------------------------------------------------------ *
 * User / favorites domain (used from Phase 6 onward).
 * ------------------------------------------------------------------ */

export interface User {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

/** Returned by register/login: a bearer token and the authenticated user. */
export interface AuthResponse {
  token: string;
  user: User;
}

export interface Favorite {
  id: string;
  userId: string;
  restaurantId: string;
  note: string | null;
  restaurant: Restaurant;
  createdAt: string;
}

export interface SearchHistoryEntry {
  id: string;
  userId: string;
  query: string;
  createdAt: string;
}
