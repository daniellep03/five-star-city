import { Router } from 'express';
import {
  blockUser,
  createReport,
  listBlocked,
  listReports,
  unblockUser,
  updateReport,
} from '../controllers/moderationController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

/** Block/unblock + reporting for signed-in users. */
export const usersRoutes = Router();
usersRoutes.use(requireAuth);
usersRoutes.get('/blocked', listBlocked);
usersRoutes.post('/:id/block', blockUser);
usersRoutes.delete('/:id/block', unblockUser);

/** Any signed-in user can file a report. */
export const reportsRoutes = Router();
reportsRoutes.use(requireAuth);
reportsRoutes.post('/', createReport);

/** Moderation dashboard — admin only. */
export const adminRoutes = Router();
adminRoutes.use(requireAuth, requireAdmin);
adminRoutes.get('/reports', listReports);
adminRoutes.patch('/reports/:id', updateReport);
