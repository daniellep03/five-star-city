import type { Request, Response, NextFunction } from 'express';

/**
 * Logs one structured line per HTTP request when the response finishes,
 * including method, path, status, and response time in milliseconds.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = performance.now();
  res.on('finish', () => {
    const responseTimeMs = Math.round(performance.now() - start);
    req.log.info(
      {
        event: 'http_request',
        method: req.method,
        path: req.path,
        status: res.statusCode,
        response_time_ms: responseTimeMs,
      },
      'http_request',
    );
  });
  next();
}
