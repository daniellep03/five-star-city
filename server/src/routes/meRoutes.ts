import { Router } from 'express';
import { clearSearchHistory } from '../controllers/privacySettingsController.js';
import { deleteAccount, exportAccount } from '../controllers/accountController.js';
import { requireAuth } from '../middleware/auth.js';

/** Account-scoped privacy actions under /api/me. Everything requires auth. */
export const meRoutes = Router();

meRoutes.use(requireAuth);
meRoutes.delete('/search-history', clearSearchHistory);
meRoutes.get('/export', exportAccount);
meRoutes.delete('/account', deleteAccount);
