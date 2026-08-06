import 'dotenv/config';

/**
 * Central place to read and validate environment configuration.
 * Keeping this in one module means the rest of the server never touches
 * `process.env` directly.
 */
export const config = {
  port: Number(process.env.PORT) || 3000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  logLevel: process.env.LOG_LEVEL || 'info',
  restaurantProvider: process.env.RESTAURANT_PROVIDER || 'mock',
  restaurantApiKey: process.env.RESTAURANT_API_KEY || '',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'change-me-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  /** Comma-separated emails allowed to access the moderation dashboard. */
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
} as const;
