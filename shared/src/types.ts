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

/** Third-party ordering / reservation links, when a provider supplies them. */
export interface OrderingLinks {
  pickup?: string | null;
  delivery?: string | null;
  reservation?: string | null;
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
  /** Optional ordering/reservation links from the provider. */
  ordering?: OrderingLinks | null;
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

/* ------------------------------------------------------------------ *
 * Privacy & Safety by Design — M1 (privacy settings + private collections).
 *
 * Guiding principle: "Discover amazing restaurants without compromising your
 * privacy." The Dining Journal is ALWAYS owner-only and favorites are private
 * by default. There is intentionally no "public" option for the journal.
 * ------------------------------------------------------------------ */

/** Fixed, non-negotiable visibility values (no "public" is ever offered). */
export type JournalVisibility = 'only_me';
export type FavoritesVisibility = 'private';

/**
 * A user's privacy preferences. `journalVisibility` and `favoritesVisibility`
 * are fixed by design and cannot be set to a public value by any request.
 */
export interface PrivacySettings {
  userId: string;
  journalVisibility: JournalVisibility; // fixed: 'only_me'
  favoritesVisibility: FavoritesVisibility; // fixed: 'private'
  allowInvitations: boolean;
  allowFriendRequests: boolean;
  allowEmailDiscovery: boolean;
  allowBadgeSharing: boolean;
  searchHistoryEnabled: boolean;
  updatedAt: string;
}

/** The mutable subset of privacy settings a client may PATCH. */
export type PrivacySettingsUpdate = Partial<
  Pick<
    PrivacySettings,
    | 'allowInvitations'
    | 'allowFriendRequests'
    | 'allowEmailDiscovery'
    | 'allowBadgeSharing'
    | 'searchHistoryEnabled'
  >
>;

/** Safe defaults: everything private, discovery off, sharing opt-in. */
export const DEFAULT_PRIVACY_SETTINGS = {
  journalVisibility: 'only_me' as JournalVisibility,
  favoritesVisibility: 'private' as FavoritesVisibility,
  allowInvitations: true,
  allowFriendRequests: true,
  allowEmailDiscovery: false,
  allowBadgeSharing: true,
  searchHistoryEnabled: true,
} satisfies Omit<PrivacySettings, 'userId' | 'updatedAt'>;

/**
 * A private, user-owned grouping of favorite restaurants (e.g. "Date Night",
 * "Hidden Gems", "Want to Try"). Private by default; sharing a collection is a
 * separate, intentional action added in a later phase.
 */
export interface FavoriteCollection {
  id: string;
  userId: string;
  name: string;
  /** Restaurant ids that belong to this collection (members are favorites). */
  restaurantIds: string[];
  createdAt: string;
}

/** Suggested starter collection names shown in the UI. */
export const SUGGESTED_COLLECTIONS = [
  'Date Night',
  'Best Sushi',
  'Coffee Shops',
  'Family Dinner',
  'Brunch',
  'Hidden Gems',
  'Want to Try',
] as const;

/* ------------------------------------------------------------------ *
 * Internal ratings & reviews — M2.
 *
 * These are Five-Star City users' OWN ratings. They are kept strictly separate
 * from external provider ratings (Google/Yelp): the UI always labels the source
 * and never blends the two into a single number.
 * ------------------------------------------------------------------ */

/** A whole-star rating from 1 to 5 used by internal reviews. */
export type StarRating = 1 | 2 | 3 | 4 | 5;

/** A review written by a Five-Star City user about a restaurant. */
export interface UserReview {
  id: string;
  restaurantId: string;
  /** The author. Owner-only edit/delete is enforced against this id. */
  reviewerId: string;
  authorName: string;
  title: string;
  body: string;
  overallRating: StarRating;
  foodRating: StarRating | null;
  serviceRating: StarRating | null;
  atmosphereRating: StarRating | null;
  valueRating: StarRating | null;
  photoUrls: string[];
  createdAt: string;
  updatedAt: string;
}

/** What a client sends to create or update a review. */
export interface ReviewInput {
  title: string;
  body: string;
  overallRating: StarRating;
  foodRating?: StarRating | null;
  serviceRating?: StarRating | null;
  atmosphereRating?: StarRating | null;
  valueRating?: StarRating | null;
  photoUrls?: string[];
}

/**
 * Aggregated internal rating for a restaurant. `source` is fixed to the app so
 * the UI can always label it as distinct from any external provider rating.
 */
export interface InternalRatingSummary {
  average: number | null; // null when there are no reviews yet
  count: number;
  source: 'five_star_city';
}

/** The reviews payload for a restaurant: internal only, clearly labeled. */
export interface RestaurantReviewsResponse {
  summary: InternalRatingSummary;
  reviews: UserReview[];
}

/* ------------------------------------------------------------------ *
 * Private Dining Journal — M3 (the flagship privacy feature).
 *
 * A Dining Journal entry is ALWAYS owner-only. By design there is:
 *   - no visibility/public field (it can never be shared or made public),
 *   - no GPS coordinates stored with an entry,
 *   - an OPTIONAL, date-only visit field (never an exact timestamp).
 * Entries never appear in search or public recommendations.
 * ------------------------------------------------------------------ */

export interface JournalEntry {
  id: string;
  /** The sole owner. Every read/write is scoped to this id from the token. */
  ownerId: string;
  restaurantId: string;
  restaurantName: string;
  personalRating: StarRating | null;
  privateNotes: string | null;
  favoriteDishes: string[];
  photoUrls: string[];
  /** Optional, DATE-ONLY (YYYY-MM-DD). Never a precise time. */
  visitedDate: string | null;
  memories: string | null;
  tags: string[];
  wouldReturn: boolean | null;
  priceNotes: string | null;
  atmosphereNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Payload to create or update a journal entry. No location fields exist. */
export interface JournalEntryInput {
  restaurantId: string;
  restaurantName: string;
  personalRating?: StarRating | null;
  privateNotes?: string | null;
  favoriteDishes?: string[];
  photoUrls?: string[];
  visitedDate?: string | null; // 'YYYY-MM-DD' or null
  memories?: string | null;
  tags?: string[];
  wouldReturn?: boolean | null;
  priceNotes?: string | null;
  atmosphereNotes?: string | null;
}

/** Journal export bundle — the user downloading their own data. */
export interface JournalExport {
  exportedAt: string;
  entryCount: number;
  entries: JournalEntry[];
}

/* ------------------------------------------------------------------ *
 * Safe sharing + private invitations — M4.
 *
 * A share payload contains ONLY a restaurant's public information — never the
 * sharer's location, journal, notes, favorites, or visit history. Invitations
 * are private (visible only to the inviter and invited people), use an
 * unguessable token, and expire after the event.
 * ------------------------------------------------------------------ */

/** Exactly the public restaurant fields that are safe to share. */
export interface SharePayload {
  restaurantId: string;
  name: string;
  address: string;
  rating: number;
  reviewCount: number;
  cuisines: string[];
  photoUrl: string | null;
  menuUrl: string | null;
  publicUrl: string;
  /** A ready-to-send message built only from the public fields above. */
  shareText: string;
}

export type InvitationStatus = 'active' | 'cancelled' | 'expired';

export interface Invitation {
  id: string;
  inviterId: string;
  inviterName: string;
  restaurantId: string;
  restaurantName: string;
  plannedDate: string; // date-only 'YYYY-MM-DD'
  plannedTime: string | null; // 'HH:MM' or null
  message: string | null;
  /** Unguessable token used for the private invite link. */
  token: string;
  inviteeEmails: string[];
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
}

export interface InvitationInput {
  restaurantId: string;
  restaurantName: string;
  plannedDate: string; // 'YYYY-MM-DD'
  plannedTime?: string | null; // 'HH:MM'
  message?: string | null;
  inviteeEmails: string[];
}

/* ------------------------------------------------------------------ *
 * Badges & Passport — M5.
 *
 * Badges celebrate achievements WITHOUT revealing where or when a user ate. A
 * shareable badge never carries restaurant names, dates, times, location, visit
 * order, or journal content — only the achievement itself.
 * ------------------------------------------------------------------ */

export interface Badge {
  id: string;
  name: string;
  description: string;
  emoji: string;
}

/** Private passport summary. Aggregate counts only — no restaurant list. */
export interface Passport {
  totalEntries: number;
  fiveStarCount: number;
  distinctTags: number;
  badgesEarned: number;
  badges: Badge[];
}

/**
 * The safe, shareable representation of a badge. Deliberately contains only the
 * achievement + an optional username + the app name — never any location or
 * visit history.
 */
export interface BadgeShareCard {
  badgeId: string;
  name: string;
  description: string;
  emoji: string;
  username: string | null;
  app: 'Five-Star City';
}

/* ------------------------------------------------------------------ *
 * Safety: blocking, reporting, moderation — M7.
 * ------------------------------------------------------------------ */

export type ReportTargetType = 'user' | 'review' | 'photo';
export type ReportStatus = 'open' | 'reviewed' | 'dismissed';

export interface Report {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
}

export interface ReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
}

/* ------------------------------------------------------------------ *
 * Account data export + deletion — M8.
 * ------------------------------------------------------------------ */

/** Everything a user can export about themselves (their right to their data). */
export interface AccountExport {
  exportedAt: string;
  user: User;
  privacySettings: PrivacySettings;
  favorites: Favorite[];
  collections: FavoriteCollection[];
  reviews: UserReview[];
  journal: JournalEntry[];
  invitations: Invitation[];
  blockedUserIds: string[];
}
