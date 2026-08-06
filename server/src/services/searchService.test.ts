import { describe, it, expect } from 'vitest';
import type { Restaurant, SearchParams } from '@five-star-city/shared';
import { applyFilters } from './searchService.js';

function make(overrides: Partial<Restaurant>): Restaurant {
  return {
    id: Math.random().toString(36).slice(2),
    name: 'R',
    address: 'A',
    coordinates: { latitude: 0, longitude: 0 },
    rating: 4.7,
    reviewCount: 100,
    cuisines: ['Italian'],
    priceLevel: 2,
    photoUrl: null,
    isOpenNow: true,
    distanceMeters: 500,
    provider: 'mock',
    ...overrides,
  };
}

const base: SearchParams = {
  minimumRating: 4.5,
  maximumRating: 5,
  minimumReviews: 20,
  sort: 'best',
  page: 1,
};

describe('applyFilters (rating band + review floor + facets)', () => {
  it('drops restaurants below the minimum rating', () => {
    const items = [make({ rating: 4.9 }), make({ rating: 4.3 })];
    expect(applyFilters(items, base)).toHaveLength(1);
  });

  it('drops restaurants below the minimum review count', () => {
    const items = [make({ reviewCount: 5 }), make({ reviewCount: 200 })];
    expect(applyFilters(items, base)).toHaveLength(1);
  });

  it('respects a raised minimumReviews', () => {
    const items = [make({ reviewCount: 100 }), make({ reviewCount: 2000 })];
    expect(applyFilters(items, { ...base, minimumReviews: 1000 })).toHaveLength(1);
  });

  it('filters by price, openNow, and cuisine', () => {
    const items = [
      make({ priceLevel: 2, isOpenNow: true, cuisines: ['Italian'] }),
      make({ priceLevel: 4, isOpenNow: true, cuisines: ['Italian'] }),
      make({ priceLevel: 2, isOpenNow: false, cuisines: ['Italian'] }),
      make({ priceLevel: 2, isOpenNow: true, cuisines: ['Thai'] }),
    ];
    expect(applyFilters(items, { ...base, price: 2 })).toHaveLength(3);
    expect(applyFilters(items, { ...base, openNow: true })).toHaveLength(3);
    expect(applyFilters(items, { ...base, cuisine: 'thai' })).toHaveLength(1);
  });
});
