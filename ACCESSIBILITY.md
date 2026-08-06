# Accessibility — the Perfect Framework concern (WCAG 2.1 AA)

Accessibility is Five-Star City's targeted framework concern. It is implemented
throughout the UI, not bolted on, and enforced with automated axe checks. Each
item below points to the exact code.

## Structure & landmarks

- Single `<main id="main-content">` landmark with a **skip-to-content link**
  (`client/src/App.tsx`, `.skip-link` in `client/src/index.css`).
- Header/nav/footer use real `<header>`, `<nav aria-label>`, `<footer>`
  (`client/src/components/layout/*`).
- Results render as a semantic `<ul>` so screen readers announce the count
  (`client/src/components/restaurant/RestaurantList.tsx`).

## Keyboard operability

- **Route-change focus management**: navigation moves focus to `<main>` so
  keyboard/SR users land on new content (`client/src/App.tsx`).
- **Accessible Tabs** with roving tabindex and Arrow/Home/End keys
  (`client/src/components/details/Tabs.tsx`).
- **Accessible modal** with focus trap, Escape to close, and focus restoration
  (`client/src/components/AccessibleModal.tsx`), used for remove-favorite
  confirmation (`client/src/pages/FavoritesPage.tsx`).
- Visible focus rings via `:focus-visible` (`client/src/index.css`); every
  interactive element is a real `<button>`/`<a>`.

## Names, labels & state

- Form controls have associated `<label>`s (search, filters, auth forms).
- Rating and price chips carry `aria-label`s; decorative glyphs are
  `aria-hidden` (`RatingBadge.tsx`, `PriceBadge.tsx`).
- Favorite button uses `aria-pressed` and a state-dependent label
  (`FavoriteButton.tsx`); bottom-nav active item uses `aria-current`, not color
  alone (`BottomNav.tsx`).
- Form errors use `role="alert"`; password field uses `aria-invalid` +
  `aria-describedby` (`LoginPage.tsx`, `RegisterPage.tsx`).

## Media & feedback

- All restaurant images have descriptive `alt` text (`RestaurantCard.tsx`,
  `DetailsHero.tsx`).
- Loading, empty, and error states use `role="status"` / `role="alert"`
  (`LoadingSkeleton.tsx`, `EmptyState.tsx`, `ErrorMessage.tsx`).

## Map alternative & motion

- The map is one of three views; **List view is the accessible alternative**,
  and the map view links to it (`SearchResultsPage.tsx`). The map is wrapped in a
  labelled `role="region"`.
- **Reduced motion**: a global `prefers-reduced-motion` rule
  (`client/src/index.css`) plus per-feature handling in the map fly-to
  (`RestaurantMap.tsx`) and the favorite-heart animation.

## Color & contrast

- AA-verified design tokens (navy `#172D3D` on surface `#FFFDF9` ≈ 12.8:1).
  Champagne is an accent only, never the sole carrier of meaning. See
  `client/src/index.css` and `DESIGN.md`.

## Automated checks

- `jest-axe` runs against key components in
  `client/src/tests/a11y.test.tsx` (`npm run test --workspace=@five-star-city/client`).
  `color-contrast` is disabled there because jsdom has no layout engine; contrast
  is guaranteed by the AA tokens above.
