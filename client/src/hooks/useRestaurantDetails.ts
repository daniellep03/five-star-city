import { useEffect, useState } from 'react';
import type { RestaurantDetails } from '@five-star-city/shared';
import { ApiRequestError, getRestaurant } from '../services/api';

type Status = 'loading' | 'success' | 'error';

interface DetailsState {
  status: Status;
  data?: RestaurantDetails;
  error?: string;
  notFound?: boolean;
}

/** Fetches full restaurant details for the given id, with cancellation. */
export function useRestaurantDetails(id: string | undefined) {
  const [state, setState] = useState<DetailsState>({ status: 'loading' });

  useEffect(() => {
    if (!id) {
      setState({ status: 'error', error: 'Missing restaurant id.' });
      return;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    getRestaurant(id, controller.signal)
      .then((data) => setState({ status: 'success', data }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const notFound = err instanceof ApiRequestError && err.status === 404;
        const message =
          err instanceof ApiRequestError ? err.message : 'Could not load this restaurant.';
        setState({ status: 'error', error: message, notFound });
      });
    return () => controller.abort();
  }, [id]);

  return state;
}
