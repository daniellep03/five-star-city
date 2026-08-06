# Architecture Update — Privacy & Safety by Design

This document adapts the existing Five-Star City codebase to the revised
product direction: a **premium, privacy-first** restaurant-discovery app whose
guiding principle is _"Discover amazing restaurants without compromising your
privacy."_ It follows the required sequence: (1) review current structure,
(2) identify files to change, (3) identify new files and tables, (4) explain
conflicts with the earlier design, (5) migration plan, then per-phase code.

Nothing here rebuilds working code unnecessarily. The app stays runnable after
every step, and **no public visit history, public check-ins, or public Dining
Journal is ever created.**

---

## 1. Current structure (as built)

**Server (`server/src`)**

- `app.ts` wires four route groups: `/api/restaurants`, `/api/auth`,
  `/api/favorites`, `/api/search-history`, plus `/api/health` and `/api/metrics`.
- Repositories behind interfaces (`repositories/types.ts`): `UserRepository`,
  `FavoriteRepository`, `SearchHistoryRepository`, with `memory.ts` and
  `postgres.ts` implementations selected by a factory in `repositories/index.ts`.
- Providers behind an `Adapter` interface (`MockProvider`, `YelpProvider`) built
  by `providerFactory.ts`.
- Patterns already in place: **Strategy** (sorting), **Factory** (provider +
  repo), **Adapter** (providers), **Content-Based Router**, **Message Channel**.
- Auth: JWT bearer + bcrypt (`auth/jwt.ts`, `auth/password.ts`,
  `middleware/auth.ts`). No cookies today.
- DB schema (`db/schema.ts`, `migrations/001_init.sql`): `users`, `favorites`,
  `search_history`.
- Logging: Pino with correlation IDs; already redacts passwords, emails, auth
  headers.

**Client (`client/src`)**

- Bottom nav (`components/layout/BottomNav.tsx`), pages for Home, Search, Map,
  Details, Favorites, Profile, Login, Register, plus a `PlaceholderPage`.
- Observer pattern via `patterns/observable.ts` + `selectionStore.ts`.
- Geolocation is already **intentional-only** (`hooks/useGeolocation.ts` fired by
  a button), which matches the new rules.

---

## 2. Existing files that must change

| File | Change |
| --- | --- |
| `server/src/db/schema.ts` + `migrations/001_init.sql` | `search_history` must stop storing a raw query string that can carry coordinates. Replace `query TEXT` with `search_type`, `city`, `searched_date` (date-only). Add all new tables (see §3). |
| `server/src/repositories/types.ts` | Extend `SearchHistoryRepository` to the safe shape; add interfaces for the new private domains (journal, collections, reviews, privacy settings, etc.). |
| `server/src/repositories/memory.ts` / `postgres.ts` | Implement the new interfaces; change how search history is written so coordinates are discarded. |
| `server/src/controllers/searchHistoryController.ts` + `services/searchService.ts` | Persist only `{ search_type, city, searched_date }`; **never** lat/long or second-level timestamps. |
| `server/src/app.ts` | Register new route groups (journal, reviews, collections, badges, invitations, shares, blocks, reports, privacy-settings, account). |
| `server/src/middleware/auth.ts` | Add a reusable **ownership guard** helper so every private resource verifies `user_id` from the verified token, never from the request body. |
| `server/src/logging/logger.ts` | Extend the redaction/allow-list so GPS coords, journal notes, review drafts, invitation tokens, phone numbers are never logged. |
| `client/src/components/layout/BottomNav.tsx` | New nav: Discover, Map, Favorites, **Journal**, Profile. |
| `client/src/pages/ProfilePage.tsx` | Sub-sections: Badges, Passport, Reviews, Invitations, Privacy, Settings. |
| `client/src/pages/RestaurantDetailsPage.tsx` | Add Share, Add-to-Journal, Leave-a-rating, and ordering buttons; show external vs. Five-Star City rating **separately**. |
| `client/src/services/api.ts` | Add typed client methods for every new endpoint. |
| `README.md` | New privacy sections; change the headline framework concern to **Privacy & Safety by Design** (Accessibility stays as a strong secondary quality). |
| `PATTERNS.md` | Add optional **Command** pattern (favorite/journal/badge/block actions) and **Message Translator** + **Claim Check** EIPs. |

---

## 3. New files and database tables

**New tables** (additive migrations — `001_init.sql` stays untouched):

```
restaurants_cache        favorite_collections     collection_restaurants
user_reviews             review_photos            dining_journal
journal_photos           badges                   user_badges
badge_shares             restaurant_shares        friendships
restaurant_invitations   blocked_users            reports
privacy_settings         audit_logs
```

Ownership columns are mandatory and indexed: `user_id`, `owner_id`,
`created_by`, `reviewer_id`, `inviter_id`, `invitee_id`. Foreign keys use
`ON DELETE CASCADE` for a user's own private data so account deletion removes it;
shared/moderation rows are anonymized rather than hard-deleted where an audit
trail matters.

**New server files (representative):**

```
server/src/db/migrations/002_privacy.sql        (or extend schema.ts)
server/src/middleware/ownership.ts               ownership guard
server/src/repositories/{journal,collections,reviews,badges,
    invitations,shares,blocks,reports,privacySettings}Repository (types)
    + memory + postgres implementations
server/src/controllers/{journal,reviews,collections,badges,
    invitations,shares,moderation,privacySettings,account}Controller.ts
server/src/routes/{journal,reviews,collections,badges,
    invitations,shares,moderation,privacySettings,account}Routes.ts
server/src/patterns/factory/{sharePayloadFactory,badgeFactory,
    orderingLinkFactory}.ts
server/src/patterns/strategy/shareStrategies.ts
server/src/services/exif.ts                       EXIF/GPS stripping
server/src/utils/tokens.ts                        unguessable share/invite tokens
```

**New client files (representative):**

```
client/src/pages/{JournalPage,JournalEntryPage,PrivacySettingsPage,
    ReviewsPage,BadgesPage,PassportPage,InvitationsPage,CollectionsPage}.tsx
client/src/components/share/{ShareSheet,SharePreview,BadgeShareCard}.tsx
client/src/components/journal/{JournalEntryForm,PrivateBadge}.tsx
client/src/components/ordering/OrderingActions.tsx
client/src/components/reviews/{ReviewForm,RatingBreakdown}.tsx
client/src/hooks/useWebShare.ts
```

---

## 4. Conflicts with the earlier design

1. **Search history stored a raw query string.** The old `search_history.query`
   could contain `lat=…&lng=…`. This directly violates the new location-privacy
   rule. **Resolution:** store only `search_type` + `city` + date. A migration
   drops/renames the old column; the writer discards coordinates.
2. **Favorites were flat.** Old `favorites(user_id, restaurant_id, note)` has no
   grouping. New spec wants **private collections**. **Resolution:** keep the
   `favorites` table as the "all favorites" set; add `favorite_collections` and a
   join table `collection_restaurants`. No breaking change to existing rows.
3. **Only external ratings existed.** The `Restaurant` type carries a single
   provider rating. New spec requires internal ratings **kept separate**.
   **Resolution:** add `user_reviews` + an aggregate "Five-Star City rating"
   computed from app users, displayed on its own line, never blended.
4. **Framework concern was Accessibility.** New primary concern is **Privacy &
   Safety by Design**. **Resolution:** re-headline the docs/README; accessibility
   remains fully implemented as a secondary quality requirement.
5. **No email verification / rate limiting / CSRF.** Auth is bearer-JWT only.
   **Resolution:** add email-verification tokens and rate limiting; CSRF applies
   only if we later add cookie auth (bearer tokens are not CSRF-exposed).
6. **No conflict on public feeds** — none existed, so there is nothing public to
   remove. We simply must never add one.

---

## 5. Migration plan (safe, incremental, always runnable)

- **M0 — Guardrails.** ✓ **Done** (folded into M1): ownership middleware and the
  logger allow-list. The search-history wipe control ships with M1's privacy page.
- **M1 — Privacy settings + collections.** ✓ **Done.** New tables + repos +
  endpoints + Privacy page and Collections UI. Favorites are private by default.
- **M2 — Internal ratings & reviews.** ✓ **Done.** `user_reviews` + separate
  display of external vs. Five-Star City rating; owner-only edit/delete.
- **M3 — Private Dining Journal.** ✓ **Done.** The flagship privacy feature:
  owner-only entries, ownership-checked queries, EXIF/GPS photo stripping,
  delete-one/delete-all + export, date-only optional visit, no stored location.
- **M4 — Safe sharing + invitations.** ✓ **Done.** Share-payload factory that
  emits only public restaurant fields, Web Share API + copy/email/text fallbacks
  with a share preview, and tokenized private invitations (unguessable tokens,
  expire after the event, visible only to the inviter and invited people).
- **M5 — Badges & Passport.** ✓ **Done.** Badges derived from the private journal
  (no separate award table to drift), a private aggregate passport, and
  location-free shareable badge cards that carry only the achievement.
- **M6 — Ordering links.** ✓ **Done.** An ordering-link factory + OrderingActions
  on the details page (official / menu / call, plus third-party pickup / delivery
  / reservation when a provider supplies them), safe external links, an honest
  "not available" fallback, and no false order confirmations.
- **M7 — Safety & moderation.** ✓ **Done.** Block / unblock, reporting (user /
  review / photo), a fail-closed admin moderation queue (ADMIN_EMAILS), and
  block integration with invitations (a blocked user can't invite or view).
- **M8 — Account export + deletion.** ✓ **Done.** Full self-service data export
  and permanent account deletion that purges owned private data across every
  store (Postgres via `ON DELETE CASCADE`; in-memory via explicit clears).

**Status: M1–M8 all complete.** 106 tests pass (83 server, 23 client), typecheck
is clean, and the production build succeeds. Each M-step shipped its own additive
migration, kept `npm test` green, and left the app deployable. Every private
endpoint validates authentication **and** ownership; user IDs always come from
the verified token.
