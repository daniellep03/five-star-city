import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { PriceLevel, SortOption } from '@five-star-city/shared';
import { SearchForm } from '../components/search/SearchForm';
import { FilterPanel, type FilterValues } from '../components/search/FilterPanel';
import { SortMenu } from '../components/search/SortMenu';
import { ViewToggle, type ViewMode } from '../components/search/ViewToggle';
import { RestaurantList } from '../components/restaurant/RestaurantList';
import { RestaurantMap } from '../components/map/RestaurantMap';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorMessage } from '../components/feedback/ErrorMessage';
import { useRestaurantSearch } from '../hooks/useRestaurantSearch';
import { useSelection } from '../patterns/selectionStore';
import type { SearchQuery } from '../services/api';
import styles from './pages.module.css';

/** Reads a typed search query from the URL so results are shareable/bookmarkable. */
function parseSearchParams(params: URLSearchParams): {
  query: SearchQuery | null;
  filters: FilterValues;
  sort: SortOption;
  heading: string;
} {
  const city = params.get('city') ?? undefined;
  const name = params.get('name') ?? undefined;
  const cuisine = params.get('cuisine') ?? undefined;
  const latRaw = params.get('latitude');
  const lngRaw = params.get('longitude');
  const latitude = latRaw ? Number(latRaw) : undefined;
  const longitude = lngRaw ? Number(lngRaw) : undefined;

  const minimumRating = Number(params.get('minimumRating') ?? 4.5);
  const minimumReviews = Number(params.get('minimumReviews') ?? 20);
  const priceRaw = params.get('price');
  const price = priceRaw ? (Number(priceRaw) as PriceLevel) : undefined;
  const openNow = params.get('openNow') === 'true';
  const sort = (params.get('sort') as SortOption) ?? 'best';

  const hasAnchor = Boolean(
    city || name || cuisine || (latitude !== undefined && longitude !== undefined),
  );

  const query: SearchQuery | null = hasAnchor
    ? {
        city,
        name,
        cuisine,
        latitude,
        longitude,
        minimumRating,
        maximumRating: 5,
        minimumReviews,
        price,
        openNow: openNow || undefined,
        sort,
      }
    : null;

  const heading = city
    ? `Top restaurants in ${city}`
    : latitude !== undefined
      ? 'Top restaurants near you'
      : cuisine
        ? `Top ${cuisine} restaurants`
        : name
          ? `Results for “${name}”`
          : 'Search restaurants';

  return {
    query,
    filters: { minimumRating, minimumReviews, price, openNow, cuisine },
    sort,
    heading,
  };
}

export function SearchResultsPage() {
  const [params, setParams] = useSearchParams();
  const { query, filters, sort, heading } = useMemo(() => parseSearchParams(params), [params]);
  const { status, results, total, center, error, hasMore, loadMore } = useRestaurantSearch(query);

  const viewParam = params.get('view');
  const initialView: ViewMode = viewParam === 'map' || viewParam === 'split' ? viewParam : 'list';
  const [view, setView] = useState<ViewMode>(initialView);
  // OBSERVER: selection lives in an observable subject the list and map observe.
  const { selectedId, setSelectedId } = useSelection();

  function updateParams(patch: Record<string, string | number | boolean | undefined>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === '' || value === false) next.delete(key);
      else next.set(key, String(value));
    }
    setParams(next);
  }

  function handleFilterChange(patch: Partial<FilterValues>) {
    updateParams({
      minimumRating: patch.minimumRating,
      minimumReviews: patch.minimumReviews,
      cuisine: patch.cuisine,
      price: patch.price,
      openNow: patch.openNow,
    });
  }

  const listBlock = (
    <>
      <p className={styles.count}>
        {total} {total === 1 ? 'restaurant' : 'restaurants'} rated{' '}
        {filters.minimumRating.toFixed(1)}★ and up
      </p>
      {results.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <RestaurantList restaurants={results} selectedId={selectedId} onSelect={setSelectedId} />
          {hasMore && (
            <div className={styles.loadMoreRow}>
              <button
                type="button"
                className={styles.loadMoreButton}
                onClick={loadMore}
                disabled={status === 'loadingMore'}
                aria-busy={status === 'loadingMore'}
              >
                {status === 'loadingMore' ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );

  const mapBlock =
    results.length > 0 ? (
      <RestaurantMap
        restaurants={results}
        center={center}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
    ) : (
      <EmptyState />
    );

  return (
    <div className={styles.results}>
      <div className={styles.resultsSearch}>
        <SearchForm
          initialCity={query?.city ?? ''}
          onSubmitCity={(city) => setParams({ city, sort })}
        />
      </div>

      {!query ? (
        <EmptyState
          title="Start with a city"
          message="Search a city above, or use “Find Restaurants Near Me” from the home screen."
        />
      ) : (
        <div className={styles.resultsLayout}>
          <aside className={styles.filters} aria-label="Filters and sorting">
            <FilterPanel value={filters} onChange={handleFilterChange} />
          </aside>

          <section className={styles.resultsMain} aria-live="polite">
            <div className={styles.resultsHeader}>
              <h1 className={styles.resultsTitle}>{heading}</h1>
              <div className={styles.headerControls}>
                <ViewToggle value={view} onChange={setView} />
                <SortMenu value={sort} onChange={(next) => updateParams({ sort: next })} />
              </div>
            </div>

            {status === 'error' && (
              <ErrorMessage message={error ?? 'Search failed.'} onRetry={() => updateParams({})} />
            )}

            {status === 'loading' && <LoadingSkeleton />}

            {(status === 'success' || status === 'loadingMore') && (
              <>
                {view === 'list' && listBlock}

                {view === 'map' && (
                  <>
                    <p className={styles.count}>
                      {total} {total === 1 ? 'restaurant' : 'restaurants'} · switch to List for a
                      screen-reader-friendly view
                    </p>
                    <div className={styles.mapPane} role="region" aria-label="Map of results">
                      {mapBlock}
                    </div>
                  </>
                )}

                {view === 'split' && (
                  <div className={styles.splitLayout}>
                    <div className={styles.splitList}>{listBlock}</div>
                    <div className={styles.splitMap} role="region" aria-label="Map of results">
                      {mapBlock}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
