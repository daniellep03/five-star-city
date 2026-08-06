import type { ParsedQs } from 'qs';
import type { PriceLevel, SearchParams, SortOption } from '@five-star-city/shared';
import { DEFAULT_FILTERS } from '@five-star-city/shared';
import { ValidationError } from '../errors.js';

const SORT_OPTIONS: readonly SortOption[] = ['rating', 'reviews', 'nearest', 'price', 'best'];

function firstString(value: ParsedQs[string]): string | undefined {
  if (typeof value === 'string') return value.trim() || undefined;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim() || undefined;
  return undefined;
}

function parseNumber(raw: string | undefined, field: string): number | undefined {
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (Number.isNaN(n)) throw new ValidationError(`"${field}" must be a number.`);
  return n;
}

/**
 * Parses and validates raw query params into a typed, defaulted SearchParams.
 * This is the single guard between untrusted input and the rest of the server;
 * every rule here (rating band, minimum reviews, coordinate pairing) is unit
 * tested in Phase 9.
 */
export function validateSearch(query: ParsedQs): SearchParams {
  const city = firstString(query.city);
  const name = firstString(query.name);
  const cuisine = firstString(query.cuisine);
  const latitude = parseNumber(firstString(query.latitude), 'latitude');
  const longitude = parseNumber(firstString(query.longitude), 'longitude');

  // A search must be anchored to something.
  if (!city && latitude === undefined && !name && !cuisine) {
    throw new ValidationError(
      'Provide at least one of: city, latitude+longitude, name, or cuisine.',
    );
  }

  // Coordinates come as a pair or not at all.
  if ((latitude === undefined) !== (longitude === undefined)) {
    throw new ValidationError('latitude and longitude must be provided together.');
  }
  if (latitude !== undefined && (latitude < -90 || latitude > 90)) {
    throw new ValidationError('latitude must be between -90 and 90.');
  }
  if (longitude !== undefined && (longitude < -180 || longitude > 180)) {
    throw new ValidationError('longitude must be between -180 and 180.');
  }

  const minimumRating =
    parseNumber(firstString(query.minimumRating), 'minimumRating') ?? DEFAULT_FILTERS.minimumRating;
  const maximumRating =
    parseNumber(firstString(query.maximumRating), 'maximumRating') ?? DEFAULT_FILTERS.maximumRating;
  if (minimumRating < 0 || minimumRating > 5 || maximumRating < 0 || maximumRating > 5) {
    throw new ValidationError('Ratings must be between 0 and 5.');
  }
  if (minimumRating > maximumRating) {
    throw new ValidationError('minimumRating cannot be greater than maximumRating.');
  }

  const minimumReviews =
    parseNumber(firstString(query.minimumReviews), 'minimumReviews') ??
    DEFAULT_FILTERS.minimumReviews;
  if (minimumReviews < 0) {
    throw new ValidationError('minimumReviews cannot be negative.');
  }

  let price: PriceLevel | undefined;
  const priceRaw = parseNumber(firstString(query.price), 'price');
  if (priceRaw !== undefined) {
    if (![1, 2, 3, 4].includes(priceRaw)) {
      throw new ValidationError('price must be 1, 2, 3, or 4.');
    }
    price = priceRaw as PriceLevel;
  }

  const openNowRaw = firstString(query.openNow);
  const openNow = openNowRaw === undefined ? undefined : openNowRaw === 'true';

  const sortRaw = firstString(query.sort) as SortOption | undefined;
  if (sortRaw && !SORT_OPTIONS.includes(sortRaw)) {
    throw new ValidationError(`sort must be one of: ${SORT_OPTIONS.join(', ')}.`);
  }
  const sort: SortOption = sortRaw ?? DEFAULT_FILTERS.sort;

  const pageRaw = parseNumber(firstString(query.page), 'page');
  const page = pageRaw === undefined ? DEFAULT_FILTERS.page : Math.max(1, Math.floor(pageRaw));

  return {
    city,
    latitude,
    longitude,
    name,
    cuisine,
    minimumRating,
    maximumRating,
    minimumReviews,
    price,
    openNow,
    sort,
    page,
  };
}
