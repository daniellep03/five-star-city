import { Router } from 'express';
import { getRestaurant, searchRestaurants } from '../controllers/restaurantController.js';
import { optionalAuth } from '../middleware/auth.js';

/**
 * Restaurant routes. `/search` is declared before `/:restaurantId` so the
 * literal path is matched first and never captured as an id. optionalAuth lets
 * the search endpoint record history for signed-in users without blocking guests.
 */
export const restaurantRoutes = Router();

restaurantRoutes.get('/search', optionalAuth, searchRestaurants);
restaurantRoutes.get('/:restaurantId', getRestaurant);
