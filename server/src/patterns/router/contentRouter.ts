import type { Coordinates, SearchParams } from '@five-star-city/shared';
import type { RestaurantProvider } from '../../providers/RestaurantProvider.js';

/**
 * ============================================================================
 * ENTERPRISE INTEGRATION PATTERN: CONTENT-BASED ROUTER
 * ============================================================================
 * Inspects the CONTENT of the incoming search request and routes it down the
 * correct path based on what the user searched by. Precedence:
 *
 *   coordinates  →  use the provided lat/lng directly (current-location search)
 *   city         →  geocode the city name to a center
 *   name/cuisine →  keyword search with no geographic anchor
 *
 * The chosen route determines the map center and is logged so every search is
 * traceable to the branch it took.
 * ============================================================================
 */
export type SearchRoute = 'by_coordinates' | 'by_city' | 'by_keyword';

export interface RoutedSearch {
  route: SearchRoute;
  center: Coordinates | null;
}

export async function routeSearch(
  params: SearchParams,
  provider: RestaurantProvider,
): Promise<RoutedSearch> {
  if (params.latitude !== undefined && params.longitude !== undefined) {
    return {
      route: 'by_coordinates',
      center: { latitude: params.latitude, longitude: params.longitude },
    };
  }

  if (params.city) {
    const center = await provider.geocodeCity(params.city);
    return { route: 'by_city', center };
  }

  // Name/cuisine-only search: no geographic anchor.
  return { route: 'by_keyword', center: null };
}
