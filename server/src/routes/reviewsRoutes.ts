import { Router } from 'express';
import { createReview, deleteReview, updateReview } from '../controllers/reviewsController.js';
import { requireAuth } from '../middleware/auth.js';

/** Writing/editing/deleting a review requires authentication (owner-scoped). */
export const reviewsRoutes = Router();

reviewsRoutes.use(requireAuth);
reviewsRoutes.post('/', createReview);
reviewsRoutes.patch('/:reviewId', updateReview);
reviewsRoutes.delete('/:reviewId', deleteReview);
