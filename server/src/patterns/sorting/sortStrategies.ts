import type { Restaurant, SortOption } from '@five-star-city/shared';

/**
 * ============================================================================
 * GoF PATTERN: STRATEGY
 * ============================================================================
 * Each sorting rule is a self-contained strategy object implementing a common
 * `SortStrategy` interface. The search service picks one at runtime by key,
 * with no branching logic of its own. Adding a new sort = adding one object to
 * the registry below.
 *
 * Files involved: this file (strategies + registry) and searchService.ts
 * (the client that selects and applies a strategy).
 * ============================================================================
 */

export interface SortContext {
  /** Optional price preference (1–4) used by the "best overall" strategy. */
  pricePreference?: number;
}

export interface SortStrategy {
  readonly id: SortOption;
  readonly label: string;
  compare(a: Restaurant, b: Restaurant, ctx: SortContext): number;
}

/** Push records with a missing value to the end regardless of sort direction. */
function nullsLast(aVal: number | null, bVal: number | null, compare: () => number): number {
  if (aVal === null && bVal === null) return 0;
  if (aVal === null) return 1;
  if (bVal === null) return -1;
  return compare();
}

const byRating: SortStrategy = {
  id: 'rating',
  label: 'Highest rating',
  compare: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
};

const byReviews: SortStrategy = {
  id: 'reviews',
  label: 'Most reviewed',
  compare: (a, b) => b.reviewCount - a.reviewCount,
};

const byNearest: SortStrategy = {
  id: 'nearest',
  label: 'Nearest',
  compare: (a, b) =>
    nullsLast(a.distanceMeters, b.distanceMeters, () => a.distanceMeters! - b.distanceMeters!),
};

const byPrice: SortStrategy = {
  id: 'price',
  label: 'Lowest price',
  compare: (a, b) => nullsLast(a.priceLevel, b.priceLevel, () => a.priceLevel! - b.priceLevel!),
};

/**
 * ---------------------------------------------------------------------------
 * "BEST OVERALL" — THE APP'S RANKING FORMULA (not an official restaurant rank).
 * ---------------------------------------------------------------------------
 * A weighted score that deliberately prevents a 5.0-with-one-review from
 * outranking a 4.8-with-thousands. Each factor is normalized to 0..1:
 *
 *   ratingNorm  = (rating - 4.0) / 1.0        // within the top band, clamped 0..1
 *   reviewsNorm = log10(reviews + 1) / log10(1001)  // saturates around 1000 reviews
 *   distanceNorm= 1 - min(distance, 10km) / 10km     // closer is better; 0.5 if unknown
 *   priceNorm   = 1 if matches user's price preference, else 0.5; 0.5 if no preference
 *
 * WEIGHTS (must sum to 1): rating 0.45, reviews 0.30, distance 0.15, price 0.10.
 * Higher score sorts first.
 */
export const BEST_OVERALL_WEIGHTS = {
  rating: 0.45,
  reviews: 0.3,
  distance: 0.15,
  price: 0.1,
} as const;

const REVIEW_SATURATION = Math.log10(1001);
const DISTANCE_HORIZON_M = 10_000;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function bestOverallScore(r: Restaurant, ctx: SortContext): number {
  const ratingNorm = clamp01((r.rating - 4.0) / 1.0);
  const reviewsNorm = clamp01(Math.log10(r.reviewCount + 1) / REVIEW_SATURATION);
  const distanceNorm =
    r.distanceMeters === null
      ? 0.5
      : clamp01(1 - Math.min(r.distanceMeters, DISTANCE_HORIZON_M) / DISTANCE_HORIZON_M);
  const priceNorm =
    ctx.pricePreference === undefined || r.priceLevel === null
      ? 0.5
      : r.priceLevel === ctx.pricePreference
        ? 1
        : 0.5;

  return (
    BEST_OVERALL_WEIGHTS.rating * ratingNorm +
    BEST_OVERALL_WEIGHTS.reviews * reviewsNorm +
    BEST_OVERALL_WEIGHTS.distance * distanceNorm +
    BEST_OVERALL_WEIGHTS.price * priceNorm
  );
}

const byBestOverall: SortStrategy = {
  id: 'best',
  label: 'Best overall',
  compare: (a, b, ctx) => bestOverallScore(b, ctx) - bestOverallScore(a, ctx),
};

/** Registry keyed by sort id. This is the Strategy pattern's lookup table. */
const STRATEGIES: Record<SortOption, SortStrategy> = {
  rating: byRating,
  reviews: byReviews,
  nearest: byNearest,
  price: byPrice,
  best: byBestOverall,
};

export function getSortStrategy(sort: SortOption): SortStrategy {
  return STRATEGIES[sort] ?? byBestOverall;
}
