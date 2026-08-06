import type { Request, Response, NextFunction } from 'express';
import { collections } from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';
import { NotFoundError, ValidationError } from '../errors.js';

function readName(req: Request): string {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) throw new ValidationError('A collection name is required.');
  if (name.length > 60) throw new ValidationError('Collection names are limited to 60 characters.');
  return name;
}

/** GET /api/collections — the user's own private collections. */
export async function listCollections(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.json(await collections.list(requireOwner(req)));
  } catch (err) {
    next(err);
  }
}

/** POST /api/collections — create a new private collection. */
export async function createCollection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const created = await collections.create(userId, readName(req));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/collections/:id — rename. Scoped to the owner. */
export async function renameCollection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const updated = await collections.rename(userId, req.params.id, readName(req));
    if (!updated) throw new NotFoundError('Collection not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/collections/:id — delete a collection you own. */
export async function deleteCollection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const removed = await collections.remove(userId, req.params.id);
    if (!removed) throw new NotFoundError('Collection not found.');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/** POST /api/collections/:id/restaurants — add a restaurant id to a collection. */
export async function addToCollection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const restaurantId = typeof req.body?.restaurantId === 'string' ? req.body.restaurantId : '';
    if (!restaurantId) throw new ValidationError('A restaurantId is required.');
    const updated = await collections.addRestaurant(userId, req.params.id, restaurantId);
    if (!updated) throw new NotFoundError('Collection not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/collections/:id/restaurants/:restaurantId — remove a member. */
export async function removeFromCollection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const updated = await collections.removeRestaurant(
      userId,
      req.params.id,
      req.params.restaurantId,
    );
    if (!updated) throw new NotFoundError('Collection not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}
