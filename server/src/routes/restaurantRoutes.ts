import { Router } from 'express';
import { getRestaurant, searchRestaurants } from '../controllers/restaurantController.js';
import { listRestaurantReviews } from '../controllers/reviewsController.js';
import { shareRestaurant } from '../controllers/shareController.js';
import { optionalAuth } from '../middleware/auth.js';

/**
 * Restaurant routes. `/search` is declared before `/:restaurantId` so the
 * literal path is matched first and never captured as an id. optionalAuth lets
 * the search endpoint record history for signed-in users without blocking guests.
 */
export const restaurantRoutes = Router();

restaurantRoutes.get('/search', optionalAuth, searchRestaurants);
// Public: the internal (Five-Star City) reviews + summary for a restaurant.
restaurantRoutes.get('/:id/reviews', listRestaurantReviews);
// Safe share payload (public restaurant info only).
restaurantRoutes.post('/:id/share', shareRestaurant);
restaurantRoutes.get('/:restaurantId', getRestaurant);
