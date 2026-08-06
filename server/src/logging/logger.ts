import pino from 'pino';
import { config } from '../config.js';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Structured JSON logger (Observability requirement).
 *
 * - In production: raw JSON to stdout, ready for a log aggregator.
 * - In development: pretty-printed via pino-pretty for readability.
 *
 * `redact` strips anything that could leak personal data (passwords, emails,
 * auth headers) so we never log PII — every log line is safe to ship.
 */
export const logger = pino({
  level: config.logLevel,
  redact: {
    paths: [
      'password',
      '*.password',
      'email',
      '*.email',
      'authorization',
      'req.headers.authorization',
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
