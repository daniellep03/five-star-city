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
import { collectionsRoutes } from './routes/collectionsRoutes.js';
import { privacySettingsRoutes } from './routes/privacySettingsRoutes.js';
import { reviewsRoutes } from './routes/reviewsRoutes.js';
import { journalRoutes } from './routes/journalRoutes.js';
import { invitationsRoutes } from './routes/invitationsRoutes.js';
import { badgesRoutes, meBadgesRoutes } from './routes/badgesRoutes.js';
import { adminRoutes, reportsRoutes, usersRoutes } from './routes/moderationRoutes.js';
import { meRoutes } from './routes/meRoutes.js';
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
  app.use('/api/collections', collectionsRoutes);
  app.use('/api/privacy-settings', privacySettingsRoutes);
  app.use('/api/reviews', reviewsRoutes);
  app.use('/api/journal', journalRoutes);
  app.use('/api/invitations', invitationsRoutes);
  app.use('/api/badges', badgesRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/me', meBadgesRoutes);
  app.use('/api/me', meRoutes);

  // Error handler must be registered last.
  app.use(errorHandler);

  return app;
}
