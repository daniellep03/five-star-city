import { Router } from 'express';
import {
  getPassport,
  listBadgeCatalog,
  listMyBadges,
  shareBadge,
} from '../controllers/badgesController.js';
import { requireAuth } from '../middleware/auth.js';

/** Public badge catalog; personal badges/passport/share require authentication. */
export const badgesRoutes = Router();

badgesRoutes.get('/', listBadgeCatalog);
badgesRoutes.post('/:badgeId/share', requireAuth, shareBadge);

/** Mounted under /api/me for the signed-in user's badges + passport. */
export const meBadgesRoutes = Router();
meBadgesRoutes.use(requireAuth);
meBadgesRoutes.get('/badges', listMyBadges);
meBadgesRoutes.get('/passport', getPassport);
