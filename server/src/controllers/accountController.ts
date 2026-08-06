import type { Request, Response, NextFunction } from 'express';
import type { AccountExport } from '@five-star-city/shared';
import {
  blocks,
  collections,
  favorites,
  invitations,
  journal,
  privacySettings,
  reviews,
  searchHistory,
  users,
} from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';
import { UnauthorizedError } from '../errors.js';

/**
 * GET /api/me/export — a full export of the user's own data.
 * The user has a right to their data; this gathers everything they own into one
 * downloadable bundle. Password hashes are never included.
 */
export async function exportAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const user = await users.findById(userId);
    if (!user) throw new UnauthorizedError();

    const [settings, favs, cols, revs, entries, invs, blocked] = await Promise.all([
      privacySettings.get(userId),
      favorites.list(userId),
      collections.list(userId),
      reviews.listForReviewer(userId),
      journal.list(userId),
      invitations.listForUser(userId, user.email),
      blocks.listBlocked(userId),
    ]);

    const bundle: AccountExport = {
      exportedAt: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt,
      },
      privacySettings: settings,
      favorites: favs,
      collections: cols,
      reviews: revs,
      journal: entries,
      invitations: invs,
      blockedUserIds: blocked,
    };
    res.setHeader('Content-Disposition', 'attachment; filename="five-star-city-account.json"');
    res.json(bundle);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/me/account — permanently deletes the account and all owned private
 * data. With Postgres, deleting the user row cascades; here we also explicitly
 * clear every store so the in-memory backend leaves nothing behind.
 */
export async function deleteAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    await Promise.all([
      journal.clear(userId),
      searchHistory.clear(userId),
      favorites.clear(userId),
      collections.clear(userId),
      reviews.clearForReviewer(userId),
      invitations.clearForInviter(userId),
      blocks.clearForUser(userId),
      privacySettings.delete(userId),
    ]);
    await users.delete(userId);
    req.log.info({ event: 'account_deleted', user_id: userId }, 'account_deleted');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
