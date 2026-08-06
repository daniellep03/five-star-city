import { Router } from 'express';
import {
  createFavorite,
  listFavorites,
  removeFavorite,
  updateFavoriteNote,
} from '../controllers/favoritesController.js';
import { requireAuth } from '../middleware/auth.js';

/** All favorites routes require authentication. */
export const favoritesRoutes = Router();

favoritesRoutes.use(requireAuth);
favoritesRoutes.get('/', listFavorites);
favoritesRoutes.post('/', createFavorite);
favoritesRoutes.delete('/:restaurantId', removeFavorite);
favoritesRoutes.patch('/:restaurantId', updateFavoriteNote);
