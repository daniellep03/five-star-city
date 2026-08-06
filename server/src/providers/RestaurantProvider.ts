import type {
  Coordinates,
  Restaurant,
  RestaurantDetails,
  SearchParams,
} from '@five-star-city/shared';

/**
 * ============================================================================
 * GoF PATTERN: ADAPTER (paired with a FACTORY in providerFactory.ts)
 * ============================================================================
 * Every restaurant data source (mock, Yelp, Google Places, Foursquare, …)
 * implements this single interface. The rest of the server depends only on the
 * interface, so swapping providers is a one-line config change and no business
 * logic changes. Each concrete provider ADAPTS a third-party API's shape into
 * our shared domain types.
 * ============================================================================
 */
export interface ProviderSearchInput {
  params: SearchParams;
  /** Resolved map center from the Content-Based Router, when available. */
  center: Coordinates | null;
}

export interface RestaurantProvider {
  /** Identifier stored on each Restaurant record, e.g. "mock" or "yelp". */
  readonly name: string;

  /** Returns candidate restaurants; the search service applies filters/sort. */
  search(input: ProviderSearchInput): Promise<Restaurant[]>;

  /** Full details for one restaurant, or null if it does not exist. */
  getDetails(id: string): Promise<RestaurantDetails | null>;

  /** Resolves a city name to coordinates, or null if unknown. */
  geocodeCity(city: string): Promise<Coordinates | null>;
}
