import type { Request, Response, NextFunction } from 'express';
import type { ReviewInput, StarRating } from '@five-star-city/shared';
import { reviews, users } from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';
import { NotFoundError, ValidationError } from '../errors.js';

/** Parses a 1–5 whole-star value; `required` toggles whether null is allowed. */
function star(value: unknown, field: string, required: boolean): StarRating | null {
  if (value === undefined || value === null) {
    if (required) throw new ValidationError(`${field} is required.`);
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) {
    throw new ValidationError(`${field} must be a whole number from 1 to 5.`);
  }
  return n as StarRating;
}

/** Validates and normalizes the request body into a ReviewInput. */
function parseReviewInput(body: unknown): ReviewInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const text = typeof b.body === 'string' ? b.body.trim() : '';
  if (!title) throw new ValidationError('A review title is required.');
  if (title.length > 120) throw new ValidationError('Titles are limited to 120 characters.');
  if (!text) throw new ValidationError('A written review is required.');
  if (text.length > 4000) throw new ValidationError('Reviews are limited to 4000 characters.');

  const photoUrls = Array.isArray(b.photoUrls)
    ? b.photoUrls.filter((u): u is string => typeof u === 'string').slice(0, 8)
    : [];

  return {
    title,
    body: text,
    overallRating: star(b.overallRating, 'overallRating', true) as StarRating,
    foodRating: star(b.foodRating, 'foodRating', false),
    serviceRating: star(b.serviceRating, 'serviceRating', false),
    atmosphereRating: star(b.atmosphereRating, 'atmosphereRating', false),
    valueRating: star(b.valueRating, 'valueRating', false),
    photoUrls,
  };
}

/** GET /api/restaurants/:id/reviews — public list + internal-only summary. */
export async function listRestaurantReviews(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const restaurantId = req.params.id;
    const [list, summary] = await Promise.all([
      reviews.listForRestaurant(restaurantId),
      reviews.summaryForRestaurant(restaurantId),
    ]);
    // Internal reviews only — never merged with external provider ratings.
    res.json({ summary, reviews: list });
  } catch (err) {
    next(err);
  }
}

/** POST /api/reviews — create (or replace) the caller's review for a restaurant. */
export async function createReview(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const restaurantId = typeof req.body?.restaurantId === 'string' ? req.body.restaurantId : '';
    if (!restaurantId) throw new ValidationError('A restaurantId is required.');
    const input = parseReviewInput(req.body);

    const user = await users.findById(userId);
    const authorName = user?.displayName ?? 'Five-Star City member';
    const review = await reviews.create(userId, authorName, restaurantId, input);
    req.log.info(
      { event: 'review_created', user_id: userId, restaurant_id: restaurantId },
      'review_created',
    );
    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/reviews/:reviewId — edit your OWN review only. */
export async function updateReview(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const input = parseReviewInput(req.body);
    const updated = await reviews.update(userId, req.params.reviewId, input);
    // null means either not found OR not owned — same 404 either way, so we
    // never disclose the existence of another user's review.
    if (!updated) throw new NotFoundError('Review not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/reviews/:reviewId — delete your OWN review only. */
export async function deleteReview(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const removed = await reviews.remove(userId, req.params.reviewId);
    if (!removed) throw new NotFoundError('Review not found.');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
