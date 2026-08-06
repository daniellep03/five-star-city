import { Router } from 'express';
import { listSearchHistory } from '../controllers/searchHistoryController.js';
import { requireAuth } from '../middleware/auth.js';

export const searchHistoryRoutes = Router();

searchHistoryRoutes.get('/', requireAuth, listSearchHistory);
