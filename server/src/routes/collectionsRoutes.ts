import { Router } from 'express';
import {
  addToCollection,
  createCollection,
  deleteCollection,
  listCollections,
  removeFromCollection,
  renameCollection,
} from '../controllers/collectionsController.js';
import { requireAuth } from '../middleware/auth.js';

/** All collection routes are private and require authentication. */
export const collectionsRoutes = Router();

collectionsRoutes.use(requireAuth);
collectionsRoutes.get('/', listCollections);
collectionsRoutes.post('/', createCollection);
collectionsRoutes.patch('/:id', renameCollection);
collectionsRoutes.delete('/:id', deleteCollection);
collectionsRoutes.post('/:id/restaurants', addToCollection);
collectionsRoutes.delete('/:id/restaurants/:restaurantId', removeFromCollection);
