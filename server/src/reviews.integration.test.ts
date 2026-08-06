import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Internal ratings & reviews (M2) — integration tests.
 *
 * Assert the key guarantees: a user can only edit/delete their OWN review
 * (IDOR protection), the internal summary is exposed separately from external
 * ratings, rating validation is enforced, and one review per (user, restaurant).
 */
const app = createApp();

async function registerUser(name: string): Promise<string> {
  const email = `rev_${name}_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: name });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

let tokenA = '';
let tokenB = '';
const restaurantId = 'aurelia';

beforeAll(async () => {
  tokenA = await registerUser('Alice');
  tokenB = await registerUser('Bob');
});

describe('Creating and reading internal reviews', () => {
  let reviewId = '';

  it('requires authentication to post a review', async () => {
    const res = await request(app)
      .post('/api/reviews')
      .send({ restaurantId, title: 'x', body: 'y', overallRating: 5 });
    expect(res.status).toBe(401);
  });

  it('rejects an out-of-range rating', async () => {
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ restaurantId, title: 'Great', body: 'Loved it', overallRating: 9 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('validation_error');
  });

  it('creates a review with sub-ratings', async () => {
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        restaurantId,
        title: 'Exceptional',
        body: 'The tasting menu was flawless.',
        overallRating: 5,
        foodRating: 5,
        serviceRating: 4,
      });
    expect(res.status).toBe(201);
    expect(res.body.overallRating).toBe(5);
    expect(res.body.serviceRating).toBe(4);
    reviewId = res.body.id;
  });

  it('exposes an internal-only summary, labeled as the app source', async () => {
    const res = await request(app).get(`/api/restaurants/${restaurantId}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.summary.source).toBe('five_star_city');
    expect(res.body.summary.count).toBeGreaterThanOrEqual(1);
    expect(res.body.reviews.length).toBeGreaterThanOrEqual(1);
  });

  it('keeps one review per user (re-posting updates in place)', async () => {
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ restaurantId, title: 'Updated', body: 'Even better second time.', overallRating: 4 });
    expect(res.status).toBe(201);

    const list = await request(app).get(`/api/restaurants/${restaurantId}/reviews`);
    const mine = list.body.reviews.filter((r: { authorName: string }) => r.authorName === 'Alice');
    expect(mine).toHaveLength(1);
    expect(mine[0].overallRating).toBe(4);
  });

  it("blocks user B from editing user A's review (IDOR)", async () => {
    const res = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Hacked', body: 'nope', overallRating: 1 });
    expect(res.status).toBe(404);
  });

  it("blocks user B from deleting user A's review (IDOR)", async () => {
    const res = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(404);
  });

  it('lets the owner delete their own review', async () => {
    const res = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(204);
  });
});
