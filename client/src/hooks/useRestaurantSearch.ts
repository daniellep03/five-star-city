import { useCallback, useEffect, useRef, useState } from 'react';
import type { Coordinates, Restaurant } from '@five-star-city/shared';
import { ApiRequestError, searchRestaurants, type SearchQuery } from '../services/api';

export type SearchStatus = 'idle' | 'loading' | 'loadingMore' | 'success' | 'error';

interface SearchState {
  status: SearchStatus;
  results: Restaurant[];
  total: number;
  page: number;
  route?: string;
  center: Coordinates | null;
  error?: string;
}

const INITIAL: SearchState = { status: 'idle', results: [], total: 0, page: 1, center: null };

/**
 * Runs a restaurant search whenever the query changes, and exposes `loadMore`
 * for pagination. A new query resets to page 1; loadMore appends the next page.
 * In-flight requests are aborted when the query changes to avoid race conditions.
 */
export function useRestaurantSearch(query: SearchQuery | null) {
  const [state, setState] = useState<SearchState>(INITIAL);
  const key = query ? JSON.stringify(query) : null;
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!query) {
      setState(INITIAL);
      return;
    }
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState((prev) => ({ ...prev, status: 'loading', page: 1 }));
    searchRestaurants({ ...query, page: 1 }, controller.signal)
      .then((res) => {
        setState({
          status: 'success',
          results: res.results,
          total: res.total,
          page: 1,
          route: res.route,
          center: res.center,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof ApiRequestError ? err.message : 'Something went wrong. Please try again.';
        setState({ status: 'error', results: [], total: 0, page: 1, center: null, error: message });
      });

    return () => controller.abort();
    // key is a stable serialization of query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loadMore = useCallback(() => {
    if (!query) return;
    const nextPage = state.page + 1;
    setState((prev) => ({ ...prev, status: 'loadingMore' }));
    searchRestaurants({ ...query, page: nextPage })
      .then((res) => {
        setState((prev) => ({
          status: 'success',
          results: [...prev.results, ...res.results],
          total: res.total,
          page: nextPage,
          route: res.route,
          center: res.center,
        }));
      })
      .catch((err: unknown) => {
        const message =
          err instanceof ApiRequestError ? err.message : 'Could not load more results.';
        setState((prev) => ({ ...prev, status: 'error', error: message }));
      });
  }, [state.page, query]);

  const hasMore = state.results.length < state.total;

  return { ...state, hasMore, loadMore };
}
