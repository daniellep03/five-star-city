import type { Request, Response, NextFunction } from 'express';
import type { BadgeShareCard } from '@five-star-city/shared';
import { journal, privacySettings, users } from '../repositories/index.js';
import {
  BADGE_CATALOG,
  buildPassport,
  computeEarnedBadgeIds,
  earnedBadges,
  getBadge,
} from '../services/badges.js';
import { requireOwner } from '../middleware/ownership.js';
import { ForbiddenError, NotFoundError } from '../errors.js';

/** GET /api/badges — the full catalog of badges that can be earned. */
export function listBadgeCatalog(_req: Request, res: Response): void {
  res.json(BADGE_CATALOG);
}

/** GET /api/me/badges — the signed-in user's earned badges. */
export async function listMyBadges(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    res.json(earnedBadges(await journal.list(userId)));
  } catch (err) {
    next(err);
  }
}

/** GET /api/me/passport — private aggregate stats + earned badges. */
export async function getPassport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireOwner(req);
    res.json(buildPassport(await journal.list(userId)));
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/badges/:badgeId/share — a safe, shareable badge card.
 * Only earned badges can be shared, only if badge sharing is enabled, and the
 * card carries no location, dates, or visit history — just the achievement.
 */
export async function shareBadge(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireOwner(req);
    const badge = getBadge(req.params.badgeId);
    if (!badge) throw new NotFoundError('Badge not found.');

    const settings = await privacySettings.get(userId);
    if (!settings.allowBadgeSharing) {
      throw new ForbiddenError('Badge sharing is turned off in your privacy settings.');
    }

    const earnedIds = computeEarnedBadgeIds(await journal.list(userId));
    if (!earnedIds.includes(badge.id)) {
      throw new ForbiddenError('You have not earned this badge yet.');
    }

    const user = await users.findById(userId);
    const card: BadgeShareCard = {
      badgeId: badge.id,
      name: badge.name,
      description: badge.description,
      emoji: badge.emoji,
      username: user?.displayName ?? null,
      app: 'Five-Star City',
    };
    res.json(card);
  } catch (err) {
    next(err);
  }
}
