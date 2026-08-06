import type { Request, Response, NextFunction } from 'express';
import { config } from '../config.js';
import { users } from '../repositories/index.js';
import { ForbiddenError, UnauthorizedError } from '../errors.js';

/**
 * Gates the moderation dashboard. Runs AFTER requireAuth: the caller must be
 * authenticated AND their email must be in the ADMIN_EMAILS allow-list. With no
 * admins configured, every request is refused (fail-closed).
 */
export async function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.userId) throw new UnauthorizedError();
    const user = await users.findById(req.userId);
    if (!user || !config.adminEmails.includes(user.email.toLowerCase())) {
      throw new ForbiddenError('Moderator access required.');
    }
    next();
  } catch (err) {
    next(err);
  }
}
