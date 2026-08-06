import type { PriceLevel } from '@five-star-city/shared';

/** "4.9" — one decimal, always. */
export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

/** "$$" for level 2, or "—" when unknown. */
export function formatPrice(level: PriceLevel | null): string {
  return level ? '$'.repeat(level) : '—';
}

/** "620 m" or "1.2 km"; "" when distance is unknown. */
export function formatDistance(meters: number | null): string {
  if (meters === null) return '';
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
