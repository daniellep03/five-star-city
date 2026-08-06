# Five-Star City — Visual Design Direction

A premium **restaurant concierge**, inspired by luxury travel and boutique-hotel
apps — not a Yelp or delivery clone. Mobile-first, spacious, elegant. The mood is
the guide; nothing here is copied from a specific reference. Accessibility (WCAG
AA) is never traded for aesthetics.

## Palette (defined as CSS variables in `client/src/index.css`)

| Token                     | Value     | Use                                               |
| ------------------------- | --------- | ------------------------------------------------- |
| `--color-bg`              | `#F3F5F6` | Page background (soft off-white / pale blue-gray) |
| `--color-surface`         | `#FFFDF9` | Cards, panels (warm champagne tint)               |
| `--color-muted-surface`   | `#E9EEF1` | Secondary surfaces, chips                         |
| `--color-primary`         | `#172D3D` | Dark navy — headings, primary buttons             |
| `--color-secondary`       | `#29495E` | Links, secondary actions                          |
| `--color-champagne`       | `#D8B78A` | Accent — active nav, highlights                   |
| `--color-champagne-light` | `#F0E2CF` | Soft accent backgrounds                           |
| `--color-text`            | `#17232C` | Body text                                         |
| `--color-muted`           | `#75818A` | Secondary text                                    |

Contrast: navy `#172D3D` on surface `#FFFDF9` ≈ 12.8:1 (passes AA & AAA). Champagne
is an **accent only** — never the sole carrier of meaning and never used as text
color on light surfaces without a navy pairing.

## Typography

- **Headings:** Playfair Display (elegant serif), weights 500–700.
- **Body & controls:** Inter (readable sans-serif), weights 400–700.
- Loaded in `client/index.html` via Google Fonts with `preconnect`.

## Shape & elevation

Large rounded cards (`--radius-lg: 24px`), soft shadows (`--shadow-card`), gentle
borders, light glassmorphism only where contrast still passes AA.

## Screen blueprints (built in Phases 3–5)

- **Home:** compact header (logo, menu, profile), editorial headline, rounded city
  search field, geolocation shortcut, horizontal category cards, featured
  restaurant cards with large photography, floating rounded bottom nav.
- **Map:** full-screen Leaflet map, floating search/filter controls, custom
  circular markers, bottom preview card, map/list/split toggles.
- **Details:** large hero photo, floating back/favorite/share buttons, name + rating
  over the image, rounded content panel overlapping the hero, tabs (Overview, Menu,
  Reviews, Popular Picks, Location).

## Bottom navigation

Floating, rounded bar: **Discover · Map · Favorites · Orders · Profile**. Active
item sits on a larger champagne circular background (decorative; the accessible
current state is conveyed via `aria-current="page"`, not color alone).

## Interaction & motion

Subtle card elevation on hover, slide-up mobile bottom sheets, skeleton loaders,
a small favorite-heart animation, smooth map panning. **All motion respects
`prefers-reduced-motion`** (global rule in `index.css`) and every interactive
element shows a visible keyboard focus ring.
