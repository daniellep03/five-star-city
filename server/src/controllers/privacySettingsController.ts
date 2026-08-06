import type { Request, Response, NextFunction } from 'express';
import type { PrivacySettingsUpdate } from '@five-star-city/shared';
import { privacySettings, searchHistory } from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';

/** Only these boolean fields may be changed. Visibility is fixed by design. */
const MUTABLE_KEYS: (keyof PrivacySettingsUpdate)[] = [
  'allowInvitations',
  'allowFriendRequests',
  'allowEmailDiscovery',
  'allowBadgeSharing',
  'searchHistoryEnabled',
];

/** GET /api/privacy-settings — the signed-in user's own settings. */
export async function getPrivacySettings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    res.json(await privacySettings.get(userId));
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/privacy-settings — updates the mutable subset only. Any attempt to
 * set journal or favorites visibility (e.g. to "public") is silently ignored:
 * the field is never read from the body, so the journal can never become public.
 */
export async function updatePrivacySettings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const patch: PrivacySettingsUpdate = {};
    for (const key of MUTABLE_KEYS) {
      if (typeof body[key] === 'boolean') patch[key] = body[key] as boolean;
    }
    res.json(await privacySettings.update(userId, patch));
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/me/search-history — privacy control to wipe search history. */
export async function clearSearchHistory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const removed = await searchHistory.clear(userId);
    req.log.info(
      { event: 'search_history_cleared', user_id: userId, removed },
      'search_history_cleared',
    );
    res.json({ removed });
  } catch (err) {
    next(err);
  }
}
