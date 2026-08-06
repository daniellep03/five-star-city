import type { Request, Response, NextFunction } from 'express';
import { getProvider } from '../providers/providerFactory.js';
import { buildSharePayload } from '../patterns/factory/sharePayloadFactory.js';
import { config } from '../config.js';
import { NotFoundError } from '../errors.js';

/**
 * POST /api/restaurants/:id/share
 * Returns a share payload containing ONLY the restaurant's public information.
 * The payload is assembled by the share-payload factory, which has no access to
 * any user data — so a share can never leak the sharer's location, journal,
 * notes, favorites, or visit history.
 */
export async function shareRestaurant(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const details = await getProvider().getDetails(req.params.id);
    if (!details) throw new NotFoundError('Restaurant not found.');
    const payload = buildSharePayload(details, config.clientUrl);
    req.log.info(
      { event: 'restaurant_shared', restaurant_id: details.id },
      'restaurant_shared',
    );
    res.json(payload);
  } catch (err) {
    next(err);
  }
}
