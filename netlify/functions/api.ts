import serverless from 'serverless-http';

/**
 * Netlify Function that runs the Express API serverlessly, so the whole app
 * (static frontend + API) lives on a single Netlify site. A redirect in
 * netlify.toml sends /api/* here.
 *
 * The Express app is loaded lazily (after forcing production env) so Pino uses
 * plain JSON logging instead of the pino-pretty worker thread, which is not
 * available in the bundled Lambda environment. With no DATABASE_URL set, the app
 * uses its in-memory stores (favorites reset between cold starts — fine for a demo).
 */
type Handler = ReturnType<typeof serverless>;

let cached: Handler | null = null;

async function getHandler(): Promise<Handler> {
  if (!cached) {
    process.env.NODE_ENV = 'production';
    if (!process.env.RESTAURANT_PROVIDER) process.env.RESTAURANT_PROVIDER = 'mock';
    const { createApp } = await import('../../server/src/app.js');
    cached = serverless(createApp());
  }
  return cached;
}

/** Normalize the incoming path so Express always sees `/api/...`. */
function normalizePath(path: string | undefined): string {
  let p = path ?? '';
  p = p.replace(/^\/\.netlify\/functions\/api/, '');
  if (!p.startsWith('/api')) p = '/api' + (p.startsWith('/') ? p : `/${p}`);
  return p;
}

export async function handler(event: Record<string, unknown>, context: unknown) {
  const run = await getHandler();
  event.path = normalizePath(event.path as string | undefined);
  return run(event, context);
}
