import type { Logger } from 'pino';
import type { Restaurant, SearchParams, SearchResponse } from '@five-star-city/shared';
import { getProvider } from '../providers/providerFactory.js';
import { routeSearch } from '../patterns/router/contentRouter.js';
import { getSortStrategy } from '../patterns/sorting/sortStrategies.js';

export const PAGE_SIZE = 12;

/** Applies the rating band, review floor, and optional facet filters. */
export function applyFilters(candidates: Restaurant[], params: SearchParams): Restaurant[] {
  const nameNeedle = params.name?.toLowerCase();
  const cuisineNeedle = params.cuisine?.toLowerCase();

  return candidates.filter((r) => {
    if (r.rating < params.minimumRating || r.rating > params.maximumRating) return false;
    if (r.reviewCount < params.minimumReviews) return false;
    if (params.price !== undefined && r.priceLevel !== params.price) return false;
    if (params.openNow === true && r.isOpenNow !== true) return false;
    if (nameNeedle && !r.name.toLowerCase().includes(nameNeedle)) return false;
    if (cuisineNeedle && !r.cuisines.some((c) => c.toLowerCase().includes(cuisineNeedle))) {
      return false;
    }
    return true;
  });
}

export interface SearchResult extends SearchResponse {
  /** Which Content-Based Router branch handled this request. */
  route: string;
}

/**
 * Orchestrates a full search: route → provider fetch → filter → sort → paginate.
 * Pure with respect to I/O except the provider call, which keeps it testable.
 */
export async function search(
  params: SearchParams,
  correlationId: string,
  log?: Logger,
): Promise<SearchResult> {
  const provider = getProvider();

  // EIP: Content-Based Router resolves the map center from the request content.
  const routed = await routeSearch(params, provider);
  log?.info({ event: 'search_route', route: routed.route, city: params.city }, 'search_route');

  const candidates = await provider.search({ params, center: routed.center });
  const filtered = applyFilters(candidates, params);

  // GoF Strategy: choose the sort algorithm at runtime by key.
  const strategy = getSortStrategy(params.sort);
  const sorted = [...filtered].sort((a, b) =>
    strategy.compare(a, b, { pricePreference: params.price }),
  );

  const total = sorted.length;
  const start = (params.page - 1) * PAGE_SIZE;
  const results = sorted.slice(start, start + PAGE_SIZE);

  return {
    results,
    total,
    page: params.page,
    pageSize: PAGE_SIZE,
    center: routed.center,
    query: params,
    correlationId,
    route: routed.route,
  };
}
