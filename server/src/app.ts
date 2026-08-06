import express, { type Express } from 'express';
import cors from 'cors';
import { config } from './config.js';
import { correlationId } from './middleware/correlationId.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { restaurantRoutes } from './routes/restaurantRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { favoritesRoutes } from './routes/favoritesRoutes.js';
import { searchHistoryRoutes } from './routes/searchHistoryRoutes.js';
import { metrics } from './logging/metrics.js';

/**
 * Builds the Express app. Kept separate from the server bootstrap (index.ts) so
 * Supertest can import and exercise the app without opening a port (Phase 9).
 */
export function createApp(): Express {
  const app = express();

  app.use(cors({ origin: config.clientUrl, credentials: true }));
  app.use(express.json());

  // Observability middleware: correlation id first, then per-request logging.
  app.use(correlationId);
  app.use(requestLogger);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'five-star-city-api',
      provider: config.restaurantProvider,
      time: new Date().toISOString(),
    });
  });

  // Lightweight metrics snapshot (a protected dashboard consumes this in Phase 9).
  app.get('/api/metrics', (_req, res) => {
    res.json(metrics.snapshot());
  });

  app.use('/api/restaurants', restaurantRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/favorites', favoritesRoutes);
  app.use('/api/search-history', searchHistoryRoutes);

  // Error handler must be registered last.
  app.use(errorHandler);

  return app;
}
