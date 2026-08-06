import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from '../config.js';

/** Signs a JWT whose subject is the user id. */
export function signToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId }, config.jwtSecret, options);
}

/** Verifies a JWT and returns the user id, or null if invalid/expired. */
export function verifyToken(token: string): string | null {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (typeof decoded === 'string') return null;
    return (decoded.sub as string | undefined) ?? null;
  } catch {
    return null;
  }
}
