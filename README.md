# Five-Star City

> A premium restaurant-discovery app that surfaces **only restaurants rated 4.5–5.0 stars** in any city — with an interactive map, menus, reviews, honestly-labeled "Popular Picks," favorites with notes, and full WCAG 2.1 AA accessibility.

**Live app (Netlify):** `<https://your-site.netlify.app>` (placeholder — frontend + API on one site)
**CI/CD (GitHub Actions):** `<https://github.com/<org>/five-star-city/actions>` (placeholder)
**Final tag:** `sprint-3-final`

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/<org>/five-star-city)

_(Update `<org>` in the button link to your GitHub org/username. It reads `netlify.toml` and deploys the frontend + API in one click.)_

---

## Problem being solved

Star ratings are noisy: a 5.0 from one reviewer looks better than a 4.8 from
thousands, and most discovery apps bury genuinely excellent restaurants under
sponsored noise. Five-Star City answers one focused question — _"where are the
consistently exceptional restaurants near me?"_ — by only ever showing 4.5★+
places, weighting rating **against review volume**, and being honest about where
every piece of data comes from.

## Main features

- Search by **city, current location, name, or cuisine**, restricted to 4.5–5.0★.
- **Filters** (minimum rating, user-editable minimum reviews, price, open-now,
  cuisine) and **five sort strategies** (highest rating, most reviewed, nearest,
  lowest price, best overall).
- **Interactive Leaflet/OpenStreetMap** map with clustered custom markers,
  map/list/split views, and two-way marker↔card selection sync.
- **Restaurant details**: hero, tabbed Overview / Menu / Reviews / Popular Picks /
  Location, directions, and share.
- **Accounts**: register/login (JWT + bcrypt), **favorites with personal notes**,
  and **recent searches**.
- **Accessibility (WCAG AA)** throughout, with automated axe checks.
- **Observability**: structured JSON logs with correlation IDs + a metrics endpoint.

## Screenshots

| Home                              | Search + map (split view)             | Details — Popular Picks                 |
| --------------------------------- | ------------------------------------- | --------------------------------------- |
| ![Home](docs/screenshot-home.png) | ![Search](docs/screenshot-search.png) | ![Details](docs/screenshot-details.png) |

> Swap these for real captures of the deployed app when it's live — same screens, real map tiles and photos.

## Technology stack

- **Frontend:** React 18, Vite, TypeScript, React Router, CSS Modules,
  Leaflet + OpenStreetMap (react-leaflet + clustering).
- **Backend:** Node, Express, TypeScript, Pino (structured logging).
- **Auth/DB:** JWT + bcrypt; PostgreSQL with an in-memory fallback (repository
  pattern) so it runs with zero DB setup.
- **Testing:** Vitest, React Testing Library, jest-axe, Supertest.
- **Tooling/CI:** ESLint, Prettier, GitHub Actions. **Deploy:** Netlify — the
  React app plus the Express API (as a Netlify Function) on a single site.

## Monorepo layout

```
five-star-city/
├── client/   # React + Vite frontend
├── server/   # Express API (keeps API keys; auth; persistence)
├── shared/   # TypeScript domain types shared by client + server
├── migrations/  # SQL schema
├── .github/workflows/  # pr-checks.yml, deploy.yml
└── sprints/  # sprint-3-reflection.md
```

---

## Local setup

Requires Node 20+.

```bash
git clone https://github.com/<org>/five-star-city.git
cd five-star-city
cp .env.example server/.env      # defaults work with no API key / no DB
npm install                      # postinstall builds the shared package

# two terminals:
npm run dev:server               # http://localhost:3000
npm run dev:client               # http://localhost:5173
```

Open http://localhost:5173. The client dev server proxies `/api` to the backend,
so no API keys ever reach the browser.

### Environment variables

See `.env.example`. Key ones:

| Variable                          | Purpose                                          |
| --------------------------------- | ------------------------------------------------ |
| `PORT`, `CLIENT_URL`, `LOG_LEVEL` | server basics                                    |
| `RESTAURANT_PROVIDER`             | `mock` (default, no key) or `yelp`               |
| `RESTAURANT_API_KEY`              | only for a real provider — **server-side only**  |
| `DATABASE_URL`                    | optional Postgres URL; blank = in-memory stores  |
| `JWT_SECRET`, `JWT_EXPIRES_IN`    | auth                                             |
| `VITE_API_BASE_URL`               | client → API base (defaults to `/api` via proxy) |

### Database setup (optional)

The app runs in-memory by default. For persistence, set `DATABASE_URL` to a
Postgres URL (Supabase/Neon/local) and run:

```bash
npm run migrate --workspace=@five-star-city/server
```

Schema: `migrations/001_init.sql` (users, favorites, search_history).

## Testing

```bash
npm test                 # client + server test suites (47 tests)
npm run lint             # ESLint
npm run format:check     # Prettier
npm run typecheck        # tsc across all workspaces
```

Coverage includes unit tests (sorting, filters, validation, Popular Picks,
geolocation, formatting), component tests (RestaurantCard, Tabs, modal, a11y),
and API integration tests (Supertest against the Express app).

## Deployment & CI/CD

Full details in **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

- **`.github/workflows/pr-checks.yml`** — on every PR to `main`:
  format → lint → typecheck → tests → build. Merge is blocked unless it passes.
- **`.github/workflows/deploy.yml`** — on merge to `main`: re-run tests + build,
  then deploy to **Netlify** (frontend + API function on one site).
- Secrets (`NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`) go in **GitHub → Settings →
  Secrets and variables → Actions**. Nothing is hard-coded. You can also connect
  the repo directly in Netlify for automatic deploys without GitHub Actions.

This is the Perfect Framework's **"CI/CD"** concern.

---

## Perfect Framework concern: Privacy & Safety by Design

Our headline concern. Guiding principle: **_"Discover amazing restaurants
without compromising your privacy."_** Any feature that could expose a user's
location history, routine, current whereabouts, or movement pattern is redesigned
or excluded.

- **No public activity timeline, feed, or check-ins.** There is no public visit
  history, no live or automatic check-ins, no follower feed, no map of where a
  user has been, and no background location tracking — by design, none of this
  is ever built.
- **Private by default.** Favorites are private; the **Dining Journal** is fixed
  to owner-only and can never be made public, shared, or searched. The privacy
  settings page offers no "public" option for either.
- **Photo metadata removal.** Before any user photo is stored, EXIF metadata —
  including GPS coordinates and capture time — is stripped
  (`server/src/services/exif.ts`), and uploads are type/size validated.
- **Ownership-based authorization.** Every private endpoint takes the user id
  from the verified token (never the request body) and scopes its query to that
  owner, preventing IDOR. See `server/src/middleware/ownership.ts`.
- **Data minimization.** Geolocation is used only when the user taps "Find
  Restaurants Near Me"; coordinates are used to search and then discarded. Search
  history stores a city and date — never GPS coordinates or second-level
  timestamps.
- **Sensitive-data-safe logging.** Structured logs allow only safe fields (event,
  correlation id, route, timing, counts, internal user id). Passwords, tokens,
  coordinates, private notes, review drafts, invite/share tokens, and contact
  details are redacted (`server/src/logging/logger.ts`).

Delivered so far (see **[ARCHITECTURE_UPDATE.md](./ARCHITECTURE_UPDATE.md)** for
the full migration plan):

- **M1** — privacy settings, private favorite collections, the ownership guard,
  hardened logging, and the search-history wipe control.
- **M2** — internal (Five-Star City) ratings & reviews, kept strictly separate
  from external provider scores, owner-only edit/delete.
- **M3** — the **private Dining Journal**: owner-only entries (rating, private
  notes, favorite dishes, tags, memories, optional date-only visit), with
  delete-one, delete-all, and JSON export; plus EXIF/GPS photo stripping.

- **M4** — safe restaurant **sharing** (public info only, via a factory that
  can't see user data) with the Web Share API + copy/email/text fallbacks and a
  share preview, plus **private meetup invitations** (unguessable tokens, expire
  after the event, visible only to the inviter and invited people).
- **M5** — **badges & a private passport**: badges derived from your journal, an
  aggregate passport, and location-free shareable badge cards (achievement only).
- **M6** — **ordering links**: official / menu / call plus third-party pickup /
  delivery / reservation when available, with an honest "not available" fallback
  and no false order confirmations.
- **M7** — **safety**: block / unblock, reporting, and a fail-closed admin
  moderation queue; blocked users can't invite or view your shared content.
- **M8** — **your data**: full self-service **data export** and permanent
  **account deletion** that purges your private data everywhere.

**All eight privacy phases (M1–M8) are complete** — 106 tests pass across client
and server. Accessibility (WCAG AA) remains fully implemented as a secondary
quality requirement.

### The private Dining Journal (M3)

`My Dining Journal` replaces any notion of a public timeline. Every entry is
owned by one user and is **never** public, shareable, or searchable:

- Every journal query is scoped to the authenticated user id from the token
  (`server/src/repositories/*` + `middleware/ownership.ts`). One user requesting
  another's entry gets a 404 — verified by IDOR tests.
- The `dining_journal` table has **no visibility column** (can't be made public)
  and **no latitude/longitude columns** (no location history is stored).
- The visit field is **optional and date-only** (`YYYY-MM-DD`); a value carrying
  a time component is rejected.
- Users can delete a single entry, delete the entire journal, and export their
  own data as JSON.

Accessibility (WCAG 2.1 AA) remains fully implemented as a strong secondary
quality requirement — see below and **[ACCESSIBILITY.md](./ACCESSIBILITY.md)**.

## Accessibility (WCAG 2.1 AA)

Implemented throughout and enforced by automated axe checks. Highlights: skip
link, route-change focus management, accessible tabs (roving tabindex + arrow
keys), a focus-trapping modal, `aria-*` labels/states, `role="status"/"alert"`
feedback, a list alternative to the map, reduced-motion support, and AA color
tokens. Full code references in **[ACCESSIBILITY.md](./ACCESSIBILITY.md)**.

## Advanced platform technology: Geolocation API

The **"Find Restaurants Near Me"** button uses
`navigator.geolocation.getCurrentPosition`. The `useGeolocation` hook
(`client/src/hooks/useGeolocation.ts`) models every outcome — permission
granted, **denied**, position **unavailable**, **timeout**, and **unsupported
browser** — each with a friendly message, and the manual city search always
remains available. API surface used: `navigator.geolocation`,
`getCurrentPosition`, `GeolocationPosition`, `GeolocationPositionError`,
`PositionOptions`.

## Design patterns

Full map with file references in **[PATTERNS.md](./PATTERNS.md)**.

- **GoF (4):** Strategy (sorting), Factory (provider + repository selection),
  Observer (selection store), Adapter (data providers).
- **EIPs (2 + bonus):** Message Channel (client↔server HTTP), Content-Based
  Router (search routing); bonus: Correlation Identifier, Idempotent Receiver.

## Observability

Structured JSON logs via Pino with a **correlation id** on every request
(`server/src/logging`), covering search requests, response times, API failures,
geolocation-anchored searches, empty results, favorite create/remove, and auth
failures. PII (passwords, emails, auth headers) is **redacted**. An in-memory
metrics registry (total/successful/failed searches, average response time,
favorite saves, external-API failures) is exposed at `GET /api/metrics` and
rendered on a development dashboard.

---

## API limitations & data disclaimers

- **Provider:** built around **Yelp Fusion** as the recommended real provider,
  behind a swappable adapter (Google Places / Foursquare also fit). Default is a
  `mock` provider with **clearly-labeled sample data** so the app runs with no key.
- **Menus:** mainstream providers don't return full structured menus. We show a
  provider menu when available, otherwise a link to the official menu, otherwise
  **clearly-labeled sample data**. We never invent prices for a real restaurant.
- **Reviews:** we display only the excerpts a provider returns (no scraping),
  each linked to its source.
- **Internal vs external ratings stay separate (M2):** Five-Star City members'
  own ratings are stored and aggregated on their own (`user_reviews`) and shown
  as a distinct "Five-Star City rating" line — never blended with the external
  provider score. The details page renders the two in separate, clearly-labeled
  sections (e.g. `Google rating: 4.7 from 2,143` vs
  `Five-Star City rating: 4.9 from 36 app users`). Every review can only be
  edited or deleted by its author (ownership-scoped by `reviewer_id`).
- **Popular Picks disclaimer:** we use this priority — verified most-ordered →
  provider popular dishes → **"Frequently mentioned in available reviews"**
  (with a mention count) → restaurant-featured → labeled demo. Review-derived
  items are **never** presented as verified "most ordered" data, and the app's
  "Best overall" ranking is labeled as _our_ formula, not an official ranking.

## Team members & responsibilities

| Name         | Responsibilities                          |
| ------------ | ----------------------------------------- |
| Danielle     | `<e.g. frontend, accessibility, map>`     |
| `<teammate>` | `<e.g. backend, auth, database>`          |
| `<teammate>` | `<e.g. CI/CD, deployment, observability>` |

## Final tag

```bash
git tag sprint-3-final
git push origin sprint-3-final
```
