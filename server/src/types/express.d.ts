import 'express';
import type { Logger } from 'pino';

/**
 * Augment Express's Request so every handler has a correlation id and a
 * request-scoped logger (a Pino child logger bound to that id).
 * Populated by the correlationId middleware.
 */
declare global {
  namespace Express {
    interface Request {
      correlationId: string;
      log: Logger;
      /** Set by requireAuth / optionalAuth when a valid bearer token is present. */
      userId?: string;
    }
  }
}

export {};
