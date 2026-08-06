import type { Badge, JournalEntry, Passport } from '@five-star-city/shared';

/**
 * Badges & Passport (M5).
 *
 * Badges are derived from the user's own Dining Journal on read, so they're
 * always consistent and never require a separate award table to drift. Crucially
 * the derivation uses only counts and tags — a badge encodes an achievement, not
 * a location or a visit history. City-specific badges are intentionally omitted
 * from auto-award because they can reveal travel patterns; "Restaurant Explorer"
 * is the safe default.
 */
export const BADGE_CATALOG: Badge[] = [
  { id: 'restaurant-explorer', name: 'Restaurant Explorer', description: 'Logged your first restaurant', emoji: '🍽️' },
  { id: 'journal-keeper', name: 'Journal Keeper', description: 'Logged 10 restaurants', emoji: '📔' },
  { id: 'five-star-collector', name: 'Five-Star Collector', description: 'Gave 5 restaurants a perfect rating', emoji: '⭐' },
  { id: 'sushi-explorer', name: 'Sushi Explorer', description: 'Explored 3 highly rated sushi spots', emoji: '🍣' },
  { id: 'coffee-explorer', name: 'Coffee Explorer', description: 'Explored 3 coffee spots', emoji: '☕' },
  { id: 'brunch-enthusiast', name: 'Brunch Enthusiast', description: 'Explored 3 brunch spots', emoji: '🥞' },
  { id: 'dessert-lover', name: 'Dessert Lover', description: 'Explored 3 dessert spots', emoji: '🍰' },
  { id: 'hidden-gem-hunter', name: 'Hidden Gem Hunter', description: 'Tagged 3 hidden gems', emoji: '💎' },
  { id: 'regular', name: 'Regular', description: 'Marked 5 places you would return to', emoji: '🔁' },
];

const byId = new Map(BADGE_CATALOG.map((b) => [b.id, b]));

function tagCount(entries: JournalEntry[], needle: string): number {
  return entries.filter((e) => e.tags.some((t) => t.toLowerCase().includes(needle))).length;
}

/** Returns the ids of badges the user has earned from their journal. */
export function computeEarnedBadgeIds(entries: JournalEntry[]): string[] {
  const earned: string[] = [];
  if (entries.length >= 1) earned.push('restaurant-explorer');
  if (entries.length >= 10) earned.push('journal-keeper');
  if (entries.filter((e) => e.personalRating === 5).length >= 5) earned.push('five-star-collector');
  if (tagCount(entries, 'sushi') >= 3) earned.push('sushi-explorer');
  if (tagCount(entries, 'coffee') >= 3) earned.push('coffee-explorer');
  if (tagCount(entries, 'brunch') >= 3) earned.push('brunch-enthusiast');
  if (tagCount(entries, 'dessert') >= 3) earned.push('dessert-lover');
  if (tagCount(entries, 'hidden') >= 3) earned.push('hidden-gem-hunter');
  if (entries.filter((e) => e.wouldReturn === true).length >= 5) earned.push('regular');
  return earned;
}

export function earnedBadges(entries: JournalEntry[]): Badge[] {
  return computeEarnedBadgeIds(entries)
    .map((id) => byId.get(id))
    .filter((b): b is Badge => Boolean(b));
}

export function getBadge(id: string): Badge | undefined {
  return byId.get(id);
}

/** Aggregate-only passport. No restaurant names or dates are included. */
export function buildPassport(entries: JournalEntry[]): Passport {
  const distinctTags = new Set<string>();
  for (const e of entries) for (const t of e.tags) distinctTags.add(t.toLowerCase());
  const badges = earnedBadges(entries);
  return {
    totalEntries: entries.length,
    fiveStarCount: entries.filter((e) => e.personalRating === 5).length,
    distinctTags: distinctTags.size,
    badgesEarned: badges.length,
    badges,
  };
}
