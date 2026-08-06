import { randomBytes } from 'node:crypto';

/**
 * Generates an unguessable, URL-safe token for private share/invite links.
 * 24 random bytes → 192 bits of entropy, base64url-encoded (no padding, safe in
 * URLs). Used so an invitation link cannot be guessed or enumerated.
 */
export function secureToken(bytes = 24): string {
  return randomBytes(bytes).toString('base64url');
}
