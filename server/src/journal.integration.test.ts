import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Private Dining Journal (M3) — integration tests.
 *
 * Guarantees: entries are owner-only (no cross-user read/edit/delete — IDOR),
 * there is no way to make an entry public, exact GPS coordinates are never
 * stored, the visit field is date-only, and delete + export work.
 */
const app = createApp();

async function registerUser(name: string): Promise<string> {
  const email = `jrnl_${name}_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: name });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

let tokenA = '';
let tokenB = '';

beforeAll(async () => {
  tokenA = await registerUser('Alice');
  tokenB = await registerUser('Bob');
});

describe('Private journal access', () => {
  it('requires authentication to read the journal', async () => {
    const res = await request(app).get('/api/journal');
    expect(res.status).toBe(401);
  });

  let entryId = '';

  it('creates a private entry and ignores any location/visibility fields', async () => {
    const res = await request(app)
      .post('/api/journal')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        restaurantId: 'aurelia',
        restaurantName: 'Aurelia',
        personalRating: 5,
        privateNotes: 'Best anniversary dinner.',
        favoriteDishes: ['Uni pasta'],
        visitedDate: '2026-08-01',
        // These should all be ignored / never stored:
        latitude: 37.785834,
        longitude: -122.406417,
        visibility: 'public',
      });
    expect(res.status).toBe(201);
    entryId = res.body.id;
    // No coordinate data is ever echoed back or stored.
    expect(res.body.latitude).toBeUndefined();
    expect(res.body.longitude).toBeUndefined();
    // No visibility concept exists on an entry.
    expect(res.body.visibility).toBeUndefined();
    expect(res.body.visitedDate).toBe('2026-08-01');
  });

  it('rejects a visit value that includes a time component', async () => {
    const res = await request(app)
      .post('/api/journal')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        restaurantId: 'aurelia',
        restaurantName: 'Aurelia',
        visitedDate: '2026-08-01T19:03:16Z',
      });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('validation_error');
  });

  it("does not expose user A's entries to user B", async () => {
    const res = await request(app).get('/api/journal').set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it("blocks user B from editing user A's entry (IDOR)", async () => {
    const res = await request(app)
      .patch(`/api/journal/${entryId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ privateNotes: 'tampered' });
    expect(res.status).toBe(404);
  });

  it("blocks user B from deleting user A's entry (IDOR)", async () => {
    const res = await request(app)
      .delete(`/api/journal/${entryId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(404);
  });

  it('lets the owner export their journal', async () => {
    const res = await request(app)
      .get('/api/journal/export')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.entryCount).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.entries)).toBe(true);
  });

  it('lets the owner delete their whole journal', async () => {
    const res = await request(app).delete('/api/journal').set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.removed).toBeGreaterThanOrEqual(1);

    const after = await request(app).get('/api/journal').set('Authorization', `Bearer ${tokenA}`);
    expect(after.body).toHaveLength(0);
  });
});
