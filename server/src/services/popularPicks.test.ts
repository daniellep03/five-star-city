import { describe, it, expect } from 'vitest';
import type { MenuCategory, Review } from '@five-star-city/shared';
import { derivePopularPicks } from './popularPicks.js';

const menu: MenuCategory[] = [
  {
    name: 'Mains',
    items: [
      { id: '1', name: 'Butter Chicken', description: null, price: 19, dietaryTags: [] },
      { id: '2', name: 'Chana Masala', description: null, price: 15, dietaryTags: ['vegan'] },
      { id: '3', name: 'Garlic Naan', description: null, price: 5, dietaryTags: ['vegetarian'] },
    ],
  },
];

const review = (text: string): Review => ({
  id: Math.random().toString(),
  author: 'A',
  rating: 5,
  text,
  date: '2026-01-01',
  source: 'demo',
  sourceUrl: null,
});

describe('derivePopularPicks (honest fallback chain)', () => {
  it('labels review-derived picks as review_mentions with a count', () => {
    const reviews = [
      review('The Butter Chicken was incredible'),
      review('Butter Chicken again, plus Garlic Naan'),
    ];
    const picks = derivePopularPicks({ menu, reviews, featured: [] });
    const butter = picks.find((p) => p.name === 'Butter Chicken');
    expect(butter?.source).toBe('review_mentions');
    expect(butter?.mentionCount).toBe(2);
    // Never mislabels as verified "most ordered".
    expect(picks.every((p) => p.source !== 'provider_verified')).toBe(true);
  });

  it('falls back to restaurant_featured when no reviews mention items', () => {
    const picks = derivePopularPicks({ menu, reviews: [], featured: ['Chana Masala'] });
    expect(picks).toHaveLength(1);
    expect(picks[0].source).toBe('restaurant_featured');
  });

  it('falls back to sample_demo when nothing else is available', () => {
    const picks = derivePopularPicks({ menu, reviews: [], featured: [] });
    expect(picks.length).toBeGreaterThan(0);
    expect(picks[0].source).toBe('sample_demo');
  });
});
