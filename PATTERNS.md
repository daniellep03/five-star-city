# Design Patterns & Enterprise Integration Patterns

Five-Star City implements **4 Gang-of-Four patterns** (≥3 required) and **2+
Enterprise Integration Patterns** (≥2 required). Each is a real, load-bearing
part of the system — not a label. Files and roles are listed below; the source
files carry matching header comments naming the pattern.

## Gang-of-Four patterns

### 1. Strategy — result sorting

Each sort option is an interchangeable strategy object with a common `compare`
signature; the search service selects one at runtime by key with no branching.

- `server/src/patterns/sorting/sortStrategies.ts` — `SortStrategy` interface,
  the five strategies (rating, reviews, nearest, price, best), and the registry.
- `server/src/services/searchService.ts` — the client that looks up a strategy
  via `getSortStrategy(params.sort)` and applies it.
- The "Best overall" strategy is the app's documented weighted ranking formula.

### 2. Factory — provider and repository selection

Factories build the right concrete implementation from configuration; callers
depend only on interfaces.

- `server/src/providers/providerFactory.ts` — creates a `MockProvider` or
  `YelpProvider` from `RESTAURANT_PROVIDER` (memoized, singleton-ish).
- `server/src/repositories/index.ts` — selects Postgres vs. in-memory
  repositories based on whether a DB pool exists.

### 3. Observer — cross-component selection sync

An observable "subject" holds the highlighted-restaurant state; the list (cards)
and the map both observe it, so a hover on a card or a click on a marker updates
every view in sync.

- `client/src/patterns/observable.ts` — generic `Observable<T>` subject
  (subscribe / setState / notify).
- `client/src/patterns/selectionStore.ts` — the selection subject +
  `useSelection` React binding via `useSyncExternalStore`.
- `client/src/pages/SearchResultsPage.tsx` — wires the store to
  `RestaurantList` and `RestaurantMap`.
- Verified by `client/src/tests/observable.test.ts`.

### 4. Adapter — pluggable data providers

Every restaurant data source adapts a third-party API into our shared domain
types behind one interface, so providers are swappable.

- `server/src/providers/RestaurantProvider.ts` — the target interface.
- `server/src/providers/mock/MockProvider.ts`,
  `server/src/providers/yelp/YelpProvider.ts` — concrete adapters.

## Enterprise Integration Patterns

### 1. Message Channel

The React frontend and the Express backend communicate over a single HTTP
channel; the browser never calls a third-party API directly.

- `client/src/services/api.ts` — the one client-side channel (all requests flow
  through `request()`; the bearer token is attached in one place).
- `server/src/routes/*.ts`, `server/src/app.ts` — the server endpoints.

### 2. Content-Based Router

The backend inspects the content of each search request and routes it by what
the user searched by (coordinates → city → keyword), resolving the map center
accordingly.

- `server/src/patterns/router/contentRouter.ts` — `routeSearch()`.
- `server/src/services/searchService.ts` — invokes the router; the chosen route
  is logged and returned to the client.

## Bonus EIPs (already present)

- **Correlation Identifier** — every request carries a correlation id through
  logs and error responses (`server/src/middleware/correlationId.ts`).
- **Idempotent Receiver** — favoriting is idempotent: the Postgres repository
  uses `INSERT … ON CONFLICT (user_id, restaurant_id) DO UPDATE`
  (`server/src/repositories/postgres.ts`), and the in-memory store returns the
  existing favorite on a repeat add.
