import pino from 'pino';
import { config } from '../config.js';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Structured JSON logger (Observability requirement).
 *
 * - In production: raw JSON to stdout, ready for a log aggregator.
 * - In development: pretty-printed via pino-pretty for readability.
 *
 * `redact` strips anything that could leak personal data so we never log PII —
 * every log line is safe to ship. Under Privacy & Safety by Design this list is
 * deliberately broad: it covers credentials, exact location, private user
 * content (journal/review drafts, notes), share/invite tokens, and contact
 * details. Safe fields to log are event name, correlation id, route, response
 * time, result count, generic error category, and the internal user id.
 */
export const logger = pino({
  level: config.logLevel,
  redact: {
    paths: [
      // Credentials & auth
      'password',
      '*.password',
      'token',
      '*.token',
      'authorization',
      'req.headers.authorization',
      // Exact location — never log precise coordinates
      'latitude',
      '*.latitude',
      'longitude',
      '*.longitude',
      'coordinates',
      '*.coordinates',
      'gps',
      '*.gps',
      // Private user content
      'note',
      '*.note',
      'notes',
      '*.notes',
      'journal',
      '*.journal',
      'review',
      '*.review',
      'reviewText',
      '*.reviewText',
      'message',
      '*.message',
      // Share / invitation secrets
      'inviteToken',
      '*.inviteToken',
      'shareToken',
      '*.shareToken',
      // Contact details
      'email',
      '*.email',
      'phone',
      '*.phone',
      'address',
      '*.address',
    ],
    censor: '[redacted]',
  },
  transport: isProduction
    ? undefined
    : {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
      },
});
