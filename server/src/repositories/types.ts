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
  UserReview,
} from '@five-star-city/shared';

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
  /** Deletes the account. In Postgres this cascades to all owned rows. */
  delete(id: string): Promise<boolean>;
}

export interface FavoriteRepository {
  list(userId: string): Promise<Favorite[]>;
  add(userId: string, restaurant: Restaurant, note: string | null): Promise<Favorite>;
  remove(userId: string, restaurantId: string): Promise<boolean>;
  updateNote(userId: string, restaurantId: string, note: string | null): Promise<Favorite | null>;
  exists(userId: string, restaurantId: string): Promise<boolean>;
  clear(userId: string): Promise<number>;
}

export interface SearchHistoryRepository {
  add(userId: string, query: string): Promise<SearchHistoryEntry>;
  list(userId: string, limit: number): Promise<SearchHistoryEntry[]>;
  /** Privacy control: deletes ALL of this user's search history. */
  clear(userId: string): Promise<number>;
}

/**
 * Privacy settings are per-user. `get` lazily creates the safe defaults on first
 * access, so a row always exists for an authenticated user.
 */
export interface PrivacySettingsRepository {
  get(userId: string): Promise<PrivacySettings>;
  update(userId: string, patch: PrivacySettingsUpdate): Promise<PrivacySettings>;
  delete(userId: string): Promise<void>;
}

/**
 * Private favorite collections. Every method is scoped to `userId`; there is no
 * way to read or mutate another user's collection through this interface.
 */
export interface CollectionRepository {
  list(userId: string): Promise<FavoriteCollection[]>;
  get(userId: string, collectionId: string): Promise<FavoriteCollection | null>;
  create(userId: string, name: string): Promise<FavoriteCollection>;
  rename(userId: string, collectionId: string, name: string): Promise<FavoriteCollection | null>;
  remove(userId: string, collectionId: string): Promise<boolean>;
  addRestaurant(
    userId: string,
    collectionId: string,
    restaurantId: string,
  ): Promise<FavoriteCollection | null>;
  removeRestaurant(
    userId: string,
    collectionId: string,
    restaurantId: string,
  ): Promise<FavoriteCollection | null>;
  clear(userId: string): Promise<number>;
}

/**
 * Internal (Five-Star City) reviews. Reads by restaurant are public; writes are
 * always owner-scoped by `reviewerId`, so a user can only edit or delete their
 * own review (prevents IDOR). One review per (reviewer, restaurant).
 */
export interface ReviewRepository {
  listForRestaurant(restaurantId: string): Promise<UserReview[]>;
  summaryForRestaurant(restaurantId: string): Promise<InternalRatingSummary>;
  getById(reviewId: string): Promise<UserReview | null>;
  getOwn(reviewerId: string, restaurantId: string): Promise<UserReview | null>;
  create(
    reviewerId: string,
    authorName: string,
    restaurantId: string,
    input: ReviewInput,
  ): Promise<UserReview>;
  /** Updates only if the review belongs to `reviewerId`; else returns null. */
  update(reviewerId: string, reviewId: string, input: ReviewInput): Promise<UserReview | null>;
  /** Deletes only if the review belongs to `reviewerId`. */
  remove(reviewerId: string, reviewId: string): Promise<boolean>;
  /** All reviews written by a user (for data export). */
  listForReviewer(reviewerId: string): Promise<UserReview[]>;
  clearForReviewer(reviewerId: string): Promise<number>;
}

/**
 * The private Dining Journal. EVERY method is scoped to `ownerId`; there is no
 * method that returns another user's entries, and no concept of public
 * visibility. `get` returns null for an entry the owner doesn't own (so an id
 * belonging to someone else is indistinguishable from a missing one).
 */
export interface JournalRepository {
  list(ownerId: string): Promise<JournalEntry[]>;
  get(ownerId: string, entryId: string): Promise<JournalEntry | null>;
  create(ownerId: string, input: JournalEntryInput): Promise<JournalEntry>;
  update(ownerId: string, entryId: string, input: JournalEntryInput): Promise<JournalEntry | null>;
  remove(ownerId: string, entryId: string): Promise<boolean>;
  /** Deletes the owner's ENTIRE journal; returns how many entries were removed. */
  clear(ownerId: string): Promise<number>;
}

/**
 * Private meetup invitations. Visible only to the inviter and the invited
 * people. `getByToken` powers the private invite link; `listForUser` returns
 * invitations a user sent or was invited to (by email). Reads lazily mark a
 * past-dated invitation as `expired`.
 */
export interface InvitationRepository {
  create(inviterId: string, inviterName: string, input: InvitationInput): Promise<Invitation>;
  /** Invitations the user created OR was invited to (matched by email). */
  listForUser(userId: string, email: string): Promise<Invitation[]>;
  getByToken(token: string): Promise<Invitation | null>;
  /** Returns the invitation only if `inviterId` created it (else null). */
  getOwn(inviterId: string, invitationId: string): Promise<Invitation | null>;
  /** Cancels only if `inviterId` is the creator. */
  cancel(inviterId: string, invitationId: string): Promise<Invitation | null>;
  clearForInviter(inviterId: string): Promise<number>;
}

/** Block relationships: `blockerId` no longer wants contact from `blockedId`. */
export interface BlockRepository {
  block(blockerId: string, blockedId: string): Promise<void>;
  unblock(blockerId: string, blockedId: string): Promise<boolean>;
  isBlocked(blockerId: string, blockedId: string): Promise<boolean>;
  listBlocked(blockerId: string): Promise<string[]>;
  /** Removes all block rows where the user is blocker or blocked. */
  clearForUser(userId: string): Promise<number>;
}

/** Abuse reports queued for moderation. */
export interface ReportRepository {
  create(reporterId: string, input: ReportInput): Promise<Report>;
  listByStatus(status: ReportStatus | 'all'): Promise<Report[]>;
  updateStatus(reportId: string, status: ReportStatus): Promise<Report | null>;
}
