import type { SortOption } from '@five-star-city/shared';

/** Sort options shown in the SortMenu. Labels mirror the server strategies. */
export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'best', label: 'Best overall' },
  { value: 'rating', label: 'Highest rating' },
  { value: 'reviews', label: 'Most reviewed' },
  { value: 'nearest', label: 'Nearest' },
  { value: 'price', label: 'Lowest price' },
];

/** Minimum-rating choices for the FilterPanel (the app only shows 4.5–5.0). */
export const RATING_OPTIONS = [4.5, 4.6, 4.7, 4.8, 4.9, 5.0];

/** Horizontal category shortcuts on the home screen. */
export const CATEGORY_EXAMPLES: { label: string; cuisine: string }[] = [
  { label: 'Italian', cuisine: 'Italian' },
  { label: 'Japanese', cuisine: 'Japanese' },
  { label: 'Seafood', cuisine: 'Seafood' },
  { label: 'Indian', cuisine: 'Indian' },
  { label: 'Bakery', cuisine: 'Bakery' },
  { label: 'Vegan', cuisine: 'Vegan' },
];

/** Featured city examples on the home screen. */
export const FEATURED_CITIES = ['San Francisco', 'New York', 'Austin', 'Seattle'];
