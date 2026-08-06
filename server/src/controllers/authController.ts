import type { Request, Response, NextFunction } from 'express';
import type { AuthResponse, User } from '@five-star-city/shared';
import { users } from '../repositories/index.js';
import type { InternalUser } from '../repositories/types.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { signToken } from '../auth/jwt.js';
import { ConflictError, UnauthorizedError, ValidationError } from '../errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

/** Strips the password hash before a user is ever sent to a client. */
function toPublicUser(user: InternalUser): User {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = readString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName = readString(req.body?.displayName);

    if (!EMAIL_RE.test(email)) throw new ValidationError('A valid email is required.');
    if (password.length < MIN_PASSWORD) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD} characters.`);
    }
    if (!displayName) throw new ValidationError('A display name is required.');

    if (await users.findByEmail(email)) {
      throw new ConflictError('An account with that email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const user = await users.create(email, displayName, passwordHash);
    req.log.info({ event: 'auth_register', user_id: user.id }, 'auth_register');

    const body: AuthResponse = { token: signToken(user.id), user: toPublicUser(user) };
    res.status(201).json(body);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = readString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const user = await users.findByEmail(email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      // Same message for both cases so we don't reveal which emails exist.
      req.log.warn({ event: 'auth_failed', email_attempted: Boolean(email) }, 'auth_failed');
      throw new UnauthorizedError('Invalid email or password.');
    }

    req.log.info({ event: 'auth_login', user_id: user.id }, 'auth_login');
    const body: AuthResponse = { token: signToken(user.id), user: toPublicUser(user) };
    res.json(body);
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.userId ? await users.findById(req.userId) : null;
    if (!user) throw new UnauthorizedError();
    res.json(toPublicUser(user));
  } catch (err) {
    next(err);
  }
}
