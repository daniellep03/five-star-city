import { describe, it, expect } from 'vitest';
import type { Restaurant } from '@five-star-city/shared';
import { bestOverallScore, getSortStrategy } from './sortStrategies.js';

function make(overrides: Partial<Restaurant>): Restaurant {
  return {
    id: 'r',
    name: 'R',
    address: 'A',
    coordinates: { latitude: 0, longitude: 0 },
    rating: 4.7,
    reviewCount: 100,
    cuisines: ['Test'],
    priceLevel: 2,
    photoUrl: null,
    isOpenNow: true,
    distanceMeters: 500,
    provider: 'mock',
    ...overrides,
  };
}

describe('sort strategies (Strategy pattern)', () => {
  it('rating sorts highest first, breaking ties by review count', () => {
    const a = make({ id: 'a', rating: 4.9, reviewCount: 100 });
    const b = make({ id: 'b', rating: 4.9, reviewCount: 900 });
    const c = make({ id: 'c', rating: 4.6, reviewCount: 5000 });
    const sorted = [a, b, c].sort((x, y) => getSortStrategy('rating').compare(x, y, {}));
    expect(sorted.map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });

  it('reviews sorts by review count descending', () => {
    const a = make({ id: 'a', reviewCount: 10 });
    const b = make({ id: 'b', reviewCount: 999 });
    const sorted = [a, b].sort((x, y) => getSortStrategy('reviews').compare(x, y, {}));
    expect(sorted[0].id).toBe('b');
  });

  it('nearest sorts by distance ascending, nulls last', () => {
    const a = make({ id: 'a', distanceMeters: 900 });
    const b = make({ id: 'b', distanceMeters: 100 });
    const c = make({ id: 'c', distanceMeters: null });
    const sorted = [a, b, c].sort((x, y) => getSortStrategy('nearest').compare(x, y, {}));
    expect(sorted.map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });

  it('best overall does NOT let a 5.0/1-review beat a 4.8/2000-review', () => {
    const trap = make({ id: 'trap', rating: 5.0, reviewCount: 1, distanceMeters: 500 });
    const solid = make({ id: 'solid', rating: 4.8, reviewCount: 2000, distanceMeters: 500 });
    expect(bestOverallScore(solid, {})).toBeGreaterThan(bestOverallScore(trap, {}));
    const sorted = [trap, solid].sort((x, y) => getSortStrategy('best').compare(x, y, {}));
    expect(sorted[0].id).toBe('solid');
  });
});
