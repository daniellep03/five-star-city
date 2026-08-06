import type { Coordinates, Restaurant, RestaurantDetails } from '@five-star-city/shared';
import type { ProviderSearchInput, RestaurantProvider } from '../RestaurantProvider.js';
import { ProviderError } from '../../errors.js';

/**
 * Real-provider ADAPTER skeleton for the Yelp Fusion API.
 *
 * This class shows exactly where a live integration plugs in. Each method would
 * call Yelp's REST API (Authorization: Bearer <API key>, kept server-side only)
 * and translate the response into our shared domain types — the same shapes the
 * MockProvider returns — so nothing downstream changes when you switch.
 *
 * Wire it up by setting RESTAURANT_PROVIDER=yelp and RESTAURANT_API_KEY in the
 * server .env, then filling in the fetch calls below. Field mapping notes:
 *   Yelp `rating` (0–5) → Restaurant.rating
 *   Yelp `review_count` → Restaurant.reviewCount
 *   Yelp `price` ("$".."$$$$") → PriceLevel 1–4
 *   Yelp `categories[].title` → cuisines
 *   Yelp `coordinates` → Coordinates
 *   Yelp business `hours`, `photos`, `phone`, `url` → details fields
 *   Yelp `/businesses/{id}/reviews` returns up to 3 excerpts + source URLs
 * Yelp does NOT provide structured menus, so Menu/Popular Picks use the same
 * fallback chain as everywhere else (link to menu, labeled sample, review mining).
 */
export class YelpProvider implements RestaurantProvider {
  readonly name = 'yelp';

  constructor(private readonly apiKey: string) {
    if (!apiKey) {
      throw new ProviderError('RESTAURANT_API_KEY is required when RESTAURANT_PROVIDER=yelp.');
    }
  }

  async geocodeCity(_city: string): Promise<Coordinates | null> {
    // Yelp accepts a `location` string directly, so a full implementation may
    // skip explicit geocoding. Left unimplemented in this skeleton.
    throw new ProviderError('YelpProvider.geocodeCity is not implemented yet.');
  }

  async search(_input: ProviderSearchInput): Promise<Restaurant[]> {
    // GET https://api.yelp.com/v3/businesses/search?term=restaurants&...
    throw new ProviderError('YelpProvider.search is not implemented yet.');
  }

  async getDetails(_id: string): Promise<RestaurantDetails | null> {
    // GET https://api.yelp.com/v3/businesses/{id} (+ /reviews)
    throw new ProviderError('YelpProvider.getDetails is not implemented yet.');
  }
}
