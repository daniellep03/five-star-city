import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Badges & Passport (M5) — integration tests.
 *
 * Guarantees: badges are earned from journal activity; a shared badge card
 * contains only the achievement (no restaurant names, dates, or location);
 * unearned badges can't be shared.
 */
const app = createApp();

async function registerUser(): Promise<string> {
  const email = `badge_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: 'Badge Tester' });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

let token = '';

beforeAll(async () => {
  token = await registerUser();
});

async function addEntry(rating: number, tags: string[] = []) {
  const res = await request(app)
    .post('/api/journal')
    .set('Authorization', `Bearer ${token}`)
    .send({ restaurantId: `r-${Math.random()}`, restaurantName: 'Test', personalRating: rating, tags });
  expect(res.status).toBe(201);
}

describe('Badges', () => {
  it('exposes a public badge catalog', async () => {
    const res = await request(app).get('/api/badges');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('id');
  });

  it('awards the first badge after a journal entry', async () => {
    await addEntry(5, ['sushi']);
    const res = await request(app).get('/api/me/badges').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.some((b: { id: string }) => b.id === 'restaurant-explorer')).toBe(true);
  });

  it('will not share an unearned badge', async () => {
    const res = await request(app)
      .post('/api/badges/journal-keeper/share') // needs 10 entries
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('shares an earned badge with NO location or visit history', async () => {
    const res = await request(app)
      .post('/api/badges/restaurant-explorer/share')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.app).toBe('Five-Star City');
    const json = JSON.stringify(res.body);
    for (const forbidden of ['restaurantId', 'restaurantName', 'visitedDate', 'latitude', 'longitude', 'tags']) {
      expect(json).not.toContain(forbidden);
    }
  });

  it('returns a private aggregate passport', async () => {
    const res = await request(app).get('/api/me/passport').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.totalEntries).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.badges)).toBe(true);
    // Aggregate only — no restaurant list is exposed.
    expect(res.body).not.toHaveProperty('entries');
  });

  it('requires auth for personal badges and passport', async () => {
    expect((await request(app).get('/api/me/badges')).status).toBe(401);
    expect((await request(app).get('/api/me/passport')).status).toBe(401);
  });
});
