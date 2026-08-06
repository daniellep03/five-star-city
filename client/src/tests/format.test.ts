import { describe, it, expect } from 'vitest';
import { formatDistance, formatPrice, formatRating } from '../utils/format';

describe('formatting / API response transformation helpers', () => {
  it('formats ratings to one decimal', () => {
    expect(formatRating(5)).toBe('5.0');
    expect(formatRating(4.9)).toBe('4.9');
    expect(formatRating(4.5)).toBe('4.5');
  });

  it('formats price level as dollar signs, or an em dash when unknown', () => {
    expect(formatPrice(1)).toBe('$');
    expect(formatPrice(4)).toBe('$$$$');
    expect(formatPrice(null)).toBe('—');
  });

  it('formats distance in meters or kilometers', () => {
    expect(formatDistance(620)).toBe('620 m');
    expect(formatDistance(1500)).toBe('1.5 km');
    expect(formatDistance(null)).toBe('');
  });
});
