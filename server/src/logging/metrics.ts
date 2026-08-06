/**
 * Tiny in-memory metrics registry (Observability requirement).
 * Counters are process-local; a real deployment would export these to
 * Prometheus/StatsD. The protected metrics dashboard (Phase 9) reads snapshot().
 */
interface MetricsState {
  totalSearches: number;
  successfulSearches: number;
  failedSearches: number;
  totalResponseMs: number;
  favoriteSaves: number;
  externalApiFailures: number;
}

const state: MetricsState = {
  totalSearches: 0,
  successfulSearches: 0,
  failedSearches: 0,
  totalResponseMs: 0,
  favoriteSaves: 0,
  externalApiFailures: 0,
};

export interface MetricsSnapshot {
  totalSearches: number;
  successfulSearches: number;
  failedSearches: number;
  averageResponseMs: number;
  favoriteSaves: number;
  externalApiFailures: number;
}

export const metrics = {
  recordSearch(succeeded: boolean, responseMs: number): void {
    state.totalSearches += 1;
    state.totalResponseMs += responseMs;
    if (succeeded) state.successfulSearches += 1;
    else state.failedSearches += 1;
  },
  recordFavoriteSave(): void {
    state.favoriteSaves += 1;
  },
  recordExternalApiFailure(): void {
    state.externalApiFailures += 1;
  },
  snapshot(): MetricsSnapshot {
    return {
      totalSearches: state.totalSearches,
      successfulSearches: state.successfulSearches,
      failedSearches: state.failedSearches,
      averageResponseMs:
        state.totalSearches === 0 ? 0 : Math.round(state.totalResponseMs / state.totalSearches),
      favoriteSaves: state.favoriteSaves,
      externalApiFailures: state.externalApiFailures,
    };
  },
};
