import { randomBytes } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { logger } from '../logging/logger.js';

/**
 * Assigns a correlation id to every request and attaches a request-scoped
 * child logger. The id flows into every log line and into error responses, so a
 * single search can be traced end-to-end. Honors an inbound X-Correlation-Id.
 */
export function correlationId(req: Request, res: Response, next: NextFunction): void {
  const inbound = req.header('x-correlation-id');
  const id = inbound ?? `req-${randomBytes(3).toString('hex')}`;
  req.correlationId = id;
  req.log = logger.child({ correlation_id: id });
  res.setHeader('X-Correlation-Id', id);
  next();
}
