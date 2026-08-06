import { randomUUID } from 'node:crypto';
import type {
  Favorite,
  FavoriteCollection,
  InternalRatingSummary,
  Invitation,
  InvitationInput,
  InvitationStatus,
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
import { DEFAULT_PRIVACY_SETTINGS } from '@five-star-city/shared';
import { secureToken } from '../utils/tokens.js';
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

/** Invitations expire after the event; compute the effective status on read. */
export function effectiveStatus(inv: Invitation): InvitationStatus {
  if (inv.status === 'cancelled') return 'cancelled';
  return Date.parse(inv.expiresAt) < Date.now() ? 'expired' : inv.status;
}

/** End-of-day (UTC) after the planned date — the invitation expires then. */
export function computeExpiry(plannedDate: string): string {
  return new Date(`${plannedDate}T23:59:59.999Z`).toISOString();
}

/**
 * Builds the persisted content fields from validated input. Restaurant identity
 * is passed separately so update() can keep the entry's original restaurant.
 * There is deliberately no location field anywhere in here.
 */
export function journalContentFromInput(input: JournalEntryInput) {
  return {
    personalRating: input.personalRating ?? null,
    privateNotes: input.privateNotes ?? null,
    favoriteDishes: input.favoriteDishes ?? [],
    photoUrls: input.photoUrls ?? [],
    visitedDate: input.visitedDate ?? null,
    memories: input.memories ?? null,
    tags: input.tags ?? [],
    wouldReturn: input.wouldReturn ?? null,
    priceNotes: input.priceNotes ?? null,
    atmosphereNotes: input.atmosphereNotes ?? null,
  };
}

/** Shared helper: average of the overall ratings, rounded to one decimal. */
export function summarize(reviews: UserReview[]): InternalRatingSummary {
  if (reviews.length === 0) return { average: null, count: 0, source: 'five_star_city' };
  const total = reviews.reduce((sum, r) => sum + r.overallRating, 0);
  return {
    average: Math.round((total / reviews.length) * 10) / 10,
    count: reviews.length,
    source: 'five_star_city',
  };
}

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

  async delete(id: string): Promise<boolean> {
    const user = this.byId.get(id);
    if (!user) return false;
    this.byId.delete(id);
    this.byEmail.delete(user.email);
    return true;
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

  async clear(userId: string): Promise<number> {
    const n = this.store.get(userId)?.size ?? 0;
    this.store.delete(userId);
    return n;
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

  async clear(userId: string): Promise<number> {
    const removed = this.store.get(userId)?.length ?? 0;
    this.store.delete(userId);
    return removed;
  }
}

export class MemoryPrivacySettingsRepository implements PrivacySettingsRepository {
  private store = new Map<string, PrivacySettings>();

  private ensure(userId: string): PrivacySettings {
    let s = this.store.get(userId);
    if (!s) {
      s = { userId, ...DEFAULT_PRIVACY_SETTINGS, updatedAt: new Date().toISOString() };
      this.store.set(userId, s);
    }
    return s;
  }

  async get(userId: string): Promise<PrivacySettings> {
    return this.ensure(userId);
  }

  async update(userId: string, patch: PrivacySettingsUpdate): Promise<PrivacySettings> {
    const current = this.ensure(userId);
    // Only the mutable subset is applied; visibility fields are never touched,
    // so the journal can never be made public through this path.
    const updated: PrivacySettings = {
      ...current,
      ...patch,
      journalVisibility: 'only_me',
      favoritesVisibility: 'private',
      updatedAt: new Date().toISOString(),
    };
    this.store.set(userId, updated);
    return updated;
  }

  async delete(userId: string): Promise<void> {
    this.store.delete(userId);
  }
}

export class MemoryCollectionRepository implements CollectionRepository {
  /** userId -> (collectionId -> {meta, members}) */
  private store = new Map<
    string,
    Map<string, { collection: FavoriteCollection; members: Set<string> }>
  >();

  private userMap(userId: string) {
    let map = this.store.get(userId);
    if (!map) {
      map = new Map();
      this.store.set(userId, map);
    }
    return map;
  }

  private toDto(entry: { collection: FavoriteCollection; members: Set<string> }): FavoriteCollection {
    return { ...entry.collection, restaurantIds: [...entry.members] };
  }

  async list(userId: string): Promise<FavoriteCollection[]> {
    return [...this.userMap(userId).values()]
      .map((e) => this.toDto(e))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async get(userId: string, collectionId: string): Promise<FavoriteCollection | null> {
    const entry = this.userMap(userId).get(collectionId);
    return entry ? this.toDto(entry) : null;
  }

  async create(userId: string, name: string): Promise<FavoriteCollection> {
    const collection: FavoriteCollection = {
      id: randomUUID(),
      userId,
      name,
      restaurantIds: [],
      createdAt: new Date().toISOString(),
    };
    this.userMap(userId).set(collection.id, { collection, members: new Set() });
    return collection;
  }

  async rename(
    userId: string,
    collectionId: string,
    name: string,
  ): Promise<FavoriteCollection | null> {
    const entry = this.userMap(userId).get(collectionId);
    if (!entry) return null;
    entry.collection = { ...entry.collection, name };
    return this.toDto(entry);
  }

  async remove(userId: string, collectionId: string): Promise<boolean> {
    return this.userMap(userId).delete(collectionId);
  }

  async addRestaurant(
    userId: string,
    collectionId: string,
    restaurantId: string,
  ): Promise<FavoriteCollection | null> {
    const entry = this.userMap(userId).get(collectionId);
    if (!entry) return null;
    entry.members.add(restaurantId);
    return this.toDto(entry);
  }

  async removeRestaurant(
    userId: string,
    collectionId: string,
    restaurantId: string,
  ): Promise<FavoriteCollection | null> {
    const entry = this.userMap(userId).get(collectionId);
    if (!entry) return null;
    entry.members.delete(restaurantId);
    return this.toDto(entry);
  }

  async clear(userId: string): Promise<number> {
    const n = this.store.get(userId)?.size ?? 0;
    this.store.delete(userId);
    return n;
  }
}

export class MemoryReviewRepository implements ReviewRepository {
  private byId = new Map<string, UserReview>();

  private applyInput(base: UserReview, input: ReviewInput): UserReview {
    return {
      ...base,
      title: input.title,
      body: input.body,
      overallRating: input.overallRating,
      foodRating: input.foodRating ?? null,
      serviceRating: input.serviceRating ?? null,
      atmosphereRating: input.atmosphereRating ?? null,
      valueRating: input.valueRating ?? null,
      photoUrls: input.photoUrls ?? base.photoUrls,
      updatedAt: new Date().toISOString(),
    };
  }

  async listForRestaurant(restaurantId: string): Promise<UserReview[]> {
    return [...this.byId.values()]
      .filter((r) => r.restaurantId === restaurantId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async summaryForRestaurant(restaurantId: string): Promise<InternalRatingSummary> {
    return summarize(await this.listForRestaurant(restaurantId));
  }

  async getById(reviewId: string): Promise<UserReview | null> {
    return this.byId.get(reviewId) ?? null;
  }

  async getOwn(reviewerId: string, restaurantId: string): Promise<UserReview | null> {
    return (
      [...this.byId.values()].find(
        (r) => r.reviewerId === reviewerId && r.restaurantId === restaurantId,
      ) ?? null
    );
  }

  async create(
    reviewerId: string,
    authorName: string,
    restaurantId: string,
    input: ReviewInput,
  ): Promise<UserReview> {
    const now = new Date().toISOString();
    // One review per (reviewer, restaurant): update in place if one exists.
    const existing = await this.getOwn(reviewerId, restaurantId);
    if (existing) {
      const updated = this.applyInput(existing, input);
      this.byId.set(updated.id, updated);
      return updated;
    }
    const review: UserReview = {
      id: randomUUID(),
      restaurantId,
      reviewerId,
      authorName,
      title: input.title,
      body: input.body,
      overallRating: input.overallRating,
      foodRating: input.foodRating ?? null,
      serviceRating: input.serviceRating ?? null,
      atmosphereRating: input.atmosphereRating ?? null,
      valueRating: input.valueRating ?? null,
      photoUrls: input.photoUrls ?? [],
      createdAt: now,
      updatedAt: now,
    };
    this.byId.set(review.id, review);
    return review;
  }

  async update(
    reviewerId: string,
    reviewId: string,
    input: ReviewInput,
  ): Promise<UserReview | null> {
    const existing = this.byId.get(reviewId);
    // Ownership check: silently refuse if it isn't the caller's review.
    if (!existing || existing.reviewerId !== reviewerId) return null;
    const updated = this.applyInput(existing, input);
    this.byId.set(reviewId, updated);
    return updated;
  }

  async remove(reviewerId: string, reviewId: string): Promise<boolean> {
    const existing = this.byId.get(reviewId);
    if (!existing || existing.reviewerId !== reviewerId) return false;
    return this.byId.delete(reviewId);
  }

  async listForReviewer(reviewerId: string): Promise<UserReview[]> {
    return [...this.byId.values()].filter((r) => r.reviewerId === reviewerId);
  }

  async clearForReviewer(reviewerId: string): Promise<number> {
    let n = 0;
    for (const [id, r] of this.byId) {
      if (r.reviewerId === reviewerId) {
        this.byId.delete(id);
        n++;
      }
    }
    return n;
  }
}

export class MemoryJournalRepository implements JournalRepository {
  private byId = new Map<string, JournalEntry>();

  private ownedSort(ownerId: string): JournalEntry[] {
    return [...this.byId.values()]
      .filter((e) => e.ownerId === ownerId)
      .sort((a, b) => {
        // Most recent visit first; entries without a date fall back to createdAt.
        const av = a.visitedDate ?? a.createdAt.slice(0, 10);
        const bv = b.visitedDate ?? b.createdAt.slice(0, 10);
        return bv.localeCompare(av);
      });
  }

  async list(ownerId: string): Promise<JournalEntry[]> {
    return this.ownedSort(ownerId);
  }

  async get(ownerId: string, entryId: string): Promise<JournalEntry | null> {
    const entry = this.byId.get(entryId);
    // Ownership check: another user's entry is reported as not found.
    return entry && entry.ownerId === ownerId ? entry : null;
  }

  async create(ownerId: string, input: JournalEntryInput): Promise<JournalEntry> {
    const now = new Date().toISOString();
    const entry: JournalEntry = {
      id: randomUUID(),
      ownerId,
      restaurantId: input.restaurantId,
      restaurantName: input.restaurantName,
      ...journalContentFromInput(input),
      createdAt: now,
      updatedAt: now,
    };
    this.byId.set(entry.id, entry);
    return entry;
  }

  async update(
    ownerId: string,
    entryId: string,
    input: JournalEntryInput,
  ): Promise<JournalEntry | null> {
    const existing = this.byId.get(entryId);
    if (!existing || existing.ownerId !== ownerId) return null;
    const updated: JournalEntry = {
      ...existing,
      // The entry keeps its original restaurant identity.
      ...journalContentFromInput(input),
      updatedAt: new Date().toISOString(),
    };
    this.byId.set(entryId, updated);
    return updated;
  }

  async remove(ownerId: string, entryId: string): Promise<boolean> {
    const existing = this.byId.get(entryId);
    if (!existing || existing.ownerId !== ownerId) return false;
    return this.byId.delete(entryId);
  }

  async clear(ownerId: string): Promise<number> {
    let removed = 0;
    for (const [id, entry] of this.byId) {
      if (entry.ownerId === ownerId) {
        this.byId.delete(id);
        removed++;
      }
    }
    return removed;
  }
}

export class MemoryInvitationRepository implements InvitationRepository {
  private byId = new Map<string, Invitation>();

  private withStatus(inv: Invitation): Invitation {
    return { ...inv, status: effectiveStatus(inv) };
  }

  async create(
    inviterId: string,
    inviterName: string,
    input: InvitationInput,
  ): Promise<Invitation> {
    const inv: Invitation = {
      id: randomUUID(),
      inviterId,
      inviterName,
      restaurantId: input.restaurantId,
      restaurantName: input.restaurantName,
      plannedDate: input.plannedDate,
      plannedTime: input.plannedTime ?? null,
      message: input.message ?? null,
      token: secureToken(),
      inviteeEmails: input.inviteeEmails.map((e) => e.toLowerCase()),
      status: 'active',
      expiresAt: computeExpiry(input.plannedDate),
      createdAt: new Date().toISOString(),
    };
    this.byId.set(inv.id, inv);
    return this.withStatus(inv);
  }

  async listForUser(userId: string, email: string): Promise<Invitation[]> {
    const lower = email.toLowerCase();
    return [...this.byId.values()]
      .filter((i) => i.inviterId === userId || i.inviteeEmails.includes(lower))
      .map((i) => this.withStatus(i))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getByToken(token: string): Promise<Invitation | null> {
    const inv = [...this.byId.values()].find((i) => i.token === token);
    return inv ? this.withStatus(inv) : null;
  }

  async getOwn(inviterId: string, invitationId: string): Promise<Invitation | null> {
    const inv = this.byId.get(invitationId);
    return inv && inv.inviterId === inviterId ? this.withStatus(inv) : null;
  }

  async cancel(inviterId: string, invitationId: string): Promise<Invitation | null> {
    const inv = this.byId.get(invitationId);
    if (!inv || inv.inviterId !== inviterId) return null;
    inv.status = 'cancelled';
    this.byId.set(invitationId, inv);
    return this.withStatus(inv);
  }

  async clearForInviter(inviterId: string): Promise<number> {
    let n = 0;
    for (const [id, inv] of this.byId) {
      if (inv.inviterId === inviterId) {
        this.byId.delete(id);
        n++;
      }
    }
    return n;
  }
}

export class MemoryBlockRepository implements BlockRepository {
  /** blockerId -> set of blockedId */
  private store = new Map<string, Set<string>>();

  async block(blockerId: string, blockedId: string): Promise<void> {
    const set = this.store.get(blockerId) ?? new Set();
    set.add(blockedId);
    this.store.set(blockerId, set);
  }

  async unblock(blockerId: string, blockedId: string): Promise<boolean> {
    return this.store.get(blockerId)?.delete(blockedId) ?? false;
  }

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    return this.store.get(blockerId)?.has(blockedId) ?? false;
  }

  async listBlocked(blockerId: string): Promise<string[]> {
    return [...(this.store.get(blockerId) ?? [])];
  }

  async clearForUser(userId: string): Promise<number> {
    let n = 0;
    if (this.store.has(userId)) {
      n += this.store.get(userId)?.size ?? 0;
      this.store.delete(userId);
    }
    for (const set of this.store.values()) {
      if (set.delete(userId)) n++;
    }
    return n;
  }
}

export class MemoryReportRepository implements ReportRepository {
  private items: Report[] = [];

  async create(reporterId: string, input: ReportInput): Promise<Report> {
    const report: Report = {
      id: randomUUID(),
      reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.items.unshift(report);
    return report;
  }

  async listByStatus(status: ReportStatus | 'all'): Promise<Report[]> {
    return status === 'all' ? [...this.items] : this.items.filter((r) => r.status === status);
  }

  async updateStatus(reportId: string, status: ReportStatus): Promise<Report | null> {
    const report = this.items.find((r) => r.id === reportId);
    if (!report) return null;
    report.status = status;
    return report;
  }
}
