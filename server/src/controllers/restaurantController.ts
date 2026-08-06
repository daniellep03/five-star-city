import type { Request, Response, NextFunction } from 'express';
import { getProvider } from '../providers/providerFactory.js';
import { validateSearch } from '../utils/validateSearch.js';
import { search } from '../services/searchService.js';
import { metrics } from '../logging/metrics.js';
import { searchHistory } from '../repositories/index.js';
import { NotFoundError } from '../errors.js';

/** Human-readable label for a search, stored in a signed-in user's history. */
function historyLabel(params: {
  city?: string;
  cuisine?: string;
  name?: string;
  latitude?: number;
}): string {
  if (params.city) return params.city;
  if (params.name) return params.name;
  if (params.cuisine) return `${params.cuisine} cuisine`;
  if (params.latitude !== undefined) return 'Near me';
  return 'Search';
}

/**
 * GET /api/restaurants/search
 * Validates query params, runs the search, emits a structured `restaurant_search`
 * log line, and records metrics. On any failure the search is logged as failed
 * and passed to the central error handler.
 */
export async function searchRestaurants(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const start = performance.now();
  try {
    const params = validateSearch(req.query);
    const result = await search(params, req.correlationId, req.log);
    const responseTimeMs = Math.round(performance.now() - start);

    metrics.recordSearch(true, responseTimeMs);
    req.log.info(
      {
        event: 'restaurant_search',
        city: params.city ?? null,
        route: result.route,
        minimum_rating: params.minimumRating,
        minimum_reviews: params.minimumReviews,
        sort: params.sort,
        results_returned: result.results.length,
        total_matches: result.total,
        response_time_ms: responseTimeMs,
        correlation_id: req.correlationId,
      },
      'restaurant_search',
    );

    if (result.total === 0) {
      req.log.info(
        { event: 'search_empty_results', city: params.city ?? null },
        'search_empty_results',
      );
    }

    // Record history for signed-in users (best-effort; never fails the search).
    if (req.userId) {
      searchHistory.add(req.userId, historyLabel(params)).catch((err: unknown) => {
        req.log.warn(
          {
            event: 'history_record_failed',
            message: err instanceof Error ? err.message : String(err),
          },
          'history_record_failed',
        );
      });
    }

    res.json(result);
  } catch (err) {
    metrics.recordSearch(false, Math.round(performance.now() - start));
    next(err);
  }
}

/**
 * GET /api/restaurants/:restaurantId
 * Returns full details (info, menu, reviews, photos, hours, Popular Picks).
 */
export async function getRestaurant(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const provider = getProvider();
    const details = await provider.getDetails(req.params.restaurantId);
    if (!details) {
      throw new NotFoundError(`No restaurant found with id "${req.params.restaurantId}".`);
    }
    res.json(details);
  } catch (err) {
    next(err);
  }
}
