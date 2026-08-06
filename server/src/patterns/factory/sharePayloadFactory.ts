import type { Restaurant, SharePayload } from '@five-star-city/shared';

/**
 * GoF FACTORY — builds a shareable payload from a restaurant.
 *
 * Privacy guarantee: this factory reads ONLY public restaurant fields. It never
 * has access to (and never includes) the sharer's location, journal, notes,
 * favorites, or visit history — sharing a restaurant can never leak user data.
 * Because the payload is constructed field-by-field here, adding a private field
 * to `Restaurant` later can never accidentally end up in a share.
 */
export function buildSharePayload(
  restaurant: Pick<
    Restaurant,
    'id' | 'name' | 'address' | 'rating' | 'reviewCount' | 'cuisines' | 'photoUrl'
  > & { menuUrl?: string | null },
  baseUrl: string,
): SharePayload {
  const publicUrl = `${baseUrl.replace(/\/$/, '')}/restaurant/${encodeURIComponent(restaurant.id)}`;
  const cuisine = restaurant.cuisines[0] ?? 'Restaurant';

  const shareText =
    `Check out this restaurant:\n\n` +
    `${restaurant.name}\n` +
    `${restaurant.rating.toFixed(1)} stars\n` +
    `${cuisine}\n` +
    `${restaurant.address}\n\n` +
    `View details and directions:\n${publicUrl}`;

  return {
    restaurantId: restaurant.id,
    name: restaurant.name,
    address: restaurant.address,
    rating: restaurant.rating,
    reviewCount: restaurant.reviewCount,
    cuisines: restaurant.cuisines,
    photoUrl: restaurant.photoUrl,
    menuUrl: restaurant.menuUrl ?? null,
    publicUrl,
    shareText,
  };
}
