import type { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../auth/jwt.js';
import { UnauthorizedError } from '../errors.js';

function extractToken(req: Request): string | null {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

/** Rejects the request with 401 unless a valid bearer token is present. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const userId = token ? verifyToken(token) : null;
  if (!userId) {
    throw new UnauthorizedError();
  }
  req.userId = userId;
  next();
}

/** Sets req.userId when a valid token is present, but never blocks the request. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const userId = token ? verifyToken(token) : null;
  if (userId) req.userId = userId;
  next();
}
