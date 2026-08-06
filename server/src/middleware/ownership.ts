import type { Request } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors.js';

/**
 * Ownership helpers — the backbone of Privacy & Safety by Design.
 *
 * RULE: the authenticated user id is ALWAYS taken from the verified token
 * (`req.userId`, set by requireAuth), never from the request body, params, or
 * query. A user id supplied by the browser is never trusted. Every private
 * resource is scoped to `requireOwner(req)` in its repository query, and any
 * row we load is checked with `assertOwner` before we act on it. Together these
 * prevent IDOR (Insecure Direct Object Reference) attacks.
 */

/** Returns the verified user id or throws 401 — use for every private route. */
export function requireOwner(req: Request): string {
  if (!req.userId) throw new UnauthorizedError();
  return req.userId;
}

/**
 * Confirms a loaded resource belongs to the authenticated user. Throws 403 on
 * mismatch (not 404), so we never reveal another user's data or its shape.
 */
export function assertOwner(resourceOwnerId: string, req: Request): void {
  const userId = requireOwner(req);
  if (resourceOwnerId !== userId) {
    throw new ForbiddenError();
  }
}
