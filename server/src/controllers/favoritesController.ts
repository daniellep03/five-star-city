import type { Request, Response, NextFunction } from 'express';
import type { Restaurant } from '@five-star-city/shared';
import { favorites } from '../repositories/index.js';
import { metrics } from '../logging/metrics.js';
import { NotFoundError, UnauthorizedError, ValidationError } from '../errors.js';

function requireUser(req: Request): string {
  if (!req.userId) throw new UnauthorizedError();
  return req.userId;
}

/** Minimal shape check so we only store well-formed restaurant snapshots. */
function isRestaurant(value: unknown): value is Restaurant {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return typeof r.id === 'string' && typeof r.name === 'string' && typeof r.rating === 'number';
}

export async function listFavorites(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.json(await favorites.list(requireUser(req)));
  } catch (err) {
    next(err);
  }
}

export async function createFavorite(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireUser(req);
    const restaurant = req.body?.restaurant;
    if (!isRestaurant(restaurant)) {
      throw new ValidationError('A valid restaurant object is required.');
    }
    const note = typeof req.body?.note === 'string' ? req.body.note : null;

    const favorite = await favorites.add(userId, restaurant, note);
    metrics.recordFavoriteSave();
    req.log.info(
      { event: 'favorite_created', user_id: userId, restaurant_id: restaurant.id },
      'favorite_created',
    );
    res.status(201).json(favorite);
  } catch (err) {
    next(err);
  }
}

export async function removeFavorite(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireUser(req);
    const removed = await favorites.remove(userId, req.params.restaurantId);
    req.log.info(
      {
        event: 'favorite_removed',
        user_id: userId,
        restaurant_id: req.params.restaurantId,
        removed,
      },
      'favorite_removed',
    );
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function updateFavoriteNote(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireUser(req);
    const note = typeof req.body?.note === 'string' ? req.body.note : null;
    const updated = await favorites.updateNote(userId, req.params.restaurantId, note);
    if (!updated) throw new NotFoundError('That restaurant is not in your favorites.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}
