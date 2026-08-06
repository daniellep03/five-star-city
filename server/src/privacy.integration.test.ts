import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Privacy & Safety by Design (M1) — integration tests.
 *
 * These assert the guarantees that make the app privacy-first: private routes
 * reject anonymous callers, one user can never see or mutate another user's
 * collections (IDOR), the Dining Journal can never be made public, favorites
 * default to private, and search history can be wiped.
 */
const app = createApp();

async function registerUser(): Promise<string> {
  const email = `priv_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: 'Priv Tester' });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

let tokenA = '';
let tokenB = '';

beforeAll(async () => {
  tokenA = await registerUser();
  tokenB = await registerUser();
});

describe('Privacy settings', () => {
  it('rejects unauthenticated access to privacy settings', async () => {
    const res = await request(app).get('/api/privacy-settings');
    expect(res.status).toBe(401);
  });

  it('returns safe private-by-default settings', async () => {
    const res = await request(app)
      .get('/api/privacy-settings')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.journalVisibility).toBe('only_me');
    expect(res.body.favoritesVisibility).toBe('private');
    expect(res.body.allowEmailDiscovery).toBe(false); // discovery off by default
  });

  it('cannot make the Dining Journal or favorites public', async () => {
    const res = await request(app)
      .patch('/api/privacy-settings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ journalVisibility: 'public', favoritesVisibility: 'public', allowInvitations: false });
    expect(res.status).toBe(200);
    // The public attempt is ignored; visibility stays fixed.
    expect(res.body.journalVisibility).toBe('only_me');
    expect(res.body.favoritesVisibility).toBe('private');
    // The legitimate toggle still applied.
    expect(res.body.allowInvitations).toBe(false);
  });
});

describe('Private collections + IDOR protection', () => {
  let collectionId = '';

  it('creates a private collection for user A', async () => {
    const res = await request(app)
      .post('/api/collections')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Hidden Gems' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Hidden Gems');
    expect(res.body.restaurantIds).toEqual([]);
    collectionId = res.body.id;
  });

  it("does not show user A's collection in user B's list", async () => {
    const res = await request(app)
      .get('/api/collections')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it("blocks user B from deleting user A's collection (IDOR)", async () => {
    const res = await request(app)
      .delete(`/api/collections/${collectionId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(404); // scoped by owner → simply not found for B
  });

  it("blocks user B from adding to user A's collection (IDOR)", async () => {
    const res = await request(app)
      .post(`/api/collections/${collectionId}/restaurants`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ restaurantId: 'aurelia' });
    expect(res.status).toBe(404);
  });

  it('lets the owner add and remove members', async () => {
    const add = await request(app)
      .post(`/api/collections/${collectionId}/restaurants`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ restaurantId: 'aurelia' });
    expect(add.status).toBe(200);
    expect(add.body.restaurantIds).toContain('aurelia');

    const remove = await request(app)
      .delete(`/api/collections/${collectionId}/restaurants/aurelia`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(remove.status).toBe(200);
    expect(remove.body.restaurantIds).not.toContain('aurelia');
  });
});

describe('Search history control', () => {
  it('clears the signed-in user search history', async () => {
    const res = await request(app)
      .delete('/api/me/search-history')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(typeof res.body.removed).toBe('number');
  });

  it('requires authentication to clear search history', async () => {
    const res = await request(app).delete('/api/me/search-history');
    expect(res.status).toBe(401);
  });
});
