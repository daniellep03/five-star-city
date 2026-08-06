import { Router } from 'express';
import {
  getPrivacySettings,
  updatePrivacySettings,
} from '../controllers/privacySettingsController.js';
import { requireAuth } from '../middleware/auth.js';

export const privacySettingsRoutes = Router();

privacySettingsRoutes.use(requireAuth);
privacySettingsRoutes.get('/', getPrivacySettings);
privacySettingsRoutes.patch('/', updatePrivacySettings);
