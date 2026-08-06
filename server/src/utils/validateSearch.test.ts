import { describe, it, expect } from 'vitest';
import type { ParsedQs } from 'qs';
import { validateSearch } from './validateSearch.js';
import { ValidationError } from '../errors.js';

const q = (obj: Record<string, string>): ParsedQs => obj as unknown as ParsedQs;

describe('validateSearch', () => {
  it('applies the default filters when only a city is given', () => {
    const params = validateSearch(q({ city: 'San Francisco' }));
    expect(params.minimumRating).toBe(4.5);
    expect(params.maximumRating).toBe(5);
    expect(params.minimumReviews).toBe(20);
    expect(params.sort).toBe('best');
    expect(params.page).toBe(1);
  });

  it('rejects a search with no anchor', () => {
    expect(() => validateSearch(q({}))).toThrow(ValidationError);
  });

  it('rejects a lone latitude without longitude', () => {
    expect(() => validateSearch(q({ latitude: '37.7' }))).toThrow(ValidationError);
  });

  it('rejects an out-of-range rating', () => {
    expect(() => validateSearch(q({ city: 'X', minimumRating: '9' }))).toThrow(ValidationError);
  });

  it('rejects minimumRating greater than maximumRating', () => {
    expect(() =>
      validateSearch(q({ city: 'X', minimumRating: '4.9', maximumRating: '4.6' })),
    ).toThrow(ValidationError);
  });

  it('rejects an unknown sort option', () => {
    expect(() => validateSearch(q({ city: 'X', sort: 'cheapest' }))).toThrow(ValidationError);
  });

  it('parses a valid coordinate + facet query', () => {
    const params = validateSearch(
      q({
        latitude: '37.77',
        longitude: '-122.41',
        minimumReviews: '50',
        price: '3',
        sort: 'nearest',
      }),
    );
    expect(params.latitude).toBeCloseTo(37.77);
    expect(params.longitude).toBeCloseTo(-122.41);
    expect(params.minimumReviews).toBe(50);
    expect(params.price).toBe(3);
    expect(params.sort).toBe('nearest');
  });
});
