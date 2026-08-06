import type { MenuCategory, PopularItem, Review } from '@five-star-city/shared';

/**
 * Derives "Popular Picks" using the assignment's honest priority chain:
 *
 *   1. Verified most-ordered data from the API            (source: provider_verified)
 *   2. API-provided popular dishes                        (source: provider_popular)
 *   3. Frequently mentioned menu items in available reviews (source: review_mentions)
 *   4. Restaurant-provided featured items                 (source: restaurant_featured)
 *   5. Clearly-labeled demo data                          (source: sample_demo)
 *
 * The MockProvider has no verified/provider-popular data, so it reaches step 3:
 * it scans review text for menu-item names and counts mentions. Results are
 * labeled "Frequently mentioned in available reviews" — never "most ordered",
 * which is only ever used when a source explicitly confirms it.
 */
export interface PopularPicksInput {
  menu: MenuCategory[];
  reviews: Review[];
  featured: string[];
}

const MAX_PICKS = 6;

export function derivePopularPicks({ menu, reviews, featured }: PopularPicksInput): PopularItem[] {
  const allItems = menu.flatMap((category) => category.items);

  // Step 3: count how many reviews mention each menu item by name.
  const mentionCounts = allItems.map((item) => {
    const needle = item.name.toLowerCase();
    const count = reviews.filter((r) => r.text.toLowerCase().includes(needle)).length;
    return { item, count };
  });

  const mentioned = mentionCounts
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_PICKS)
    .map<PopularItem>(({ item, count }) => ({
      name: item.name,
      description: item.description,
      price: item.price,
      photoUrl: null,
      source: 'review_mentions',
      mentionCount: count,
      dietaryTags: item.dietaryTags,
    }));

  if (mentioned.length > 0) return mentioned;

  // Step 4: fall back to restaurant-provided featured items.
  const featuredPicks = featured
    .map((name) => allItems.find((item) => item.name === name))
    .filter((item): item is NonNullable<typeof item> => item !== undefined)
    .slice(0, MAX_PICKS)
    .map<PopularItem>((item) => ({
      name: item.name,
      description: item.description,
      price: item.price,
      photoUrl: null,
      source: 'restaurant_featured',
      mentionCount: null,
      dietaryTags: item.dietaryTags,
    }));

  if (featuredPicks.length > 0) return featuredPicks;

  // Step 5: last resort — a couple of menu items, clearly labeled as demo.
  return allItems.slice(0, 3).map<PopularItem>((item) => ({
    name: item.name,
    description: item.description,
    price: item.price,
    photoUrl: null,
    source: 'sample_demo',
    mentionCount: null,
    dietaryTags: item.dietaryTags,
  }));
}
