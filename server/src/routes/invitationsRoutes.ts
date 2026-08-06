import { Router } from 'express';
import {
  cancelInvitation,
  createInvitation,
  getInvitationByToken,
  listInvitations,
} from '../controllers/invitationsController.js';
import { requireAuth } from '../middleware/auth.js';

/** All invitation routes are private and require authentication. */
export const invitationsRoutes = Router();

invitationsRoutes.use(requireAuth);
invitationsRoutes.post('/', createInvitation);
invitationsRoutes.get('/', listInvitations);
// `/token/:token` before `/:id` so the literal segment matches first.
invitationsRoutes.get('/token/:token', getInvitationByToken);
invitationsRoutes.delete('/:id', cancelInvitation);
