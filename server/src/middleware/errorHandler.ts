import type { ErrorRequestHandler } from 'express';
import type { ApiError } from '@five-star-city/shared';
import { AppError } from '../errors.js';

/**
 * Central error handler. Every thrown error ends up here and becomes a
 * consistent ApiError JSON body. Known AppErrors keep their status/code;
 * anything unexpected is logged with a stack and returned as a generic 500 so
 * we never leak internals to the client.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const correlationId = req.correlationId ?? 'unknown';

  if (err instanceof AppError) {
    req.log?.warn(
      { event: 'request_error', code: err.code, status: err.statusCode, message: err.message },
      'request_error',
    );
    const body: ApiError = { error: err.code, message: err.message, correlationId };
    res.status(err.statusCode).json(body);
    return;
  }

  const message = err instanceof Error ? err.message : 'Unknown error';
  const stack = err instanceof Error ? err.stack : undefined;
  req.log?.error({ event: 'unhandled_error', message, stack }, 'unhandled_error');

  const body: ApiError = {
    error: 'internal_error',
    message: 'An unexpected error occurred.',
    correlationId,
  };
  res.status(500).json(body);
};
