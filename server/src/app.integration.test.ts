import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

const app = createApp();

describe('API integration (Supertest)', () => {
  describe('GET /api/restaurants/search', () => {
    it('returns filtered results for a city', async () => {
      const res = await request(app).get('/api/restaurants/search?city=San Francisco');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.results)).toBe(true);
      // Default filters (4.5+, 20+ reviews) exclude the low-rating/low-review mocks.
      expect(res.body.results.every((r: { rating: number }) => r.rating >= 4.5)).toBe(true);
      expect(res.body.correlationId).toBeTruthy();
    });

    it('returns 400 with an error body when no anchor is given', async () => {
      const res = await request(app).get('/api/restaurants/search');
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('validation_error');
      expect(res.body.correlationId).toBeTruthy();
    });
  });

  describe('GET /api/restaurants/:id', () => {
    it('returns full details for a known restaurant', async () => {
      const res = await request(app).get('/api/restaurants/aurelia');
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Aurelia');
      expect(res.body.menu.source).toBeTruthy();
      expect(Array.isArray(res.body.popularItems)).toBe(true);
    });

    it('returns 404 for an unknown restaurant', async () => {
      const res = await request(app).get('/api/restaurants/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('not_found');
    });
  });

  describe('auth + favorites flow', () => {
    const email = `test_${Date.now()}@example.com`;
    let token = '';

    it('registers a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email, password: 'supersecret', displayName: 'Tester' });
      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe(email);
      token = res.body.token;
    });

    it('rejects a duplicate registration with 409', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email, password: 'supersecret', displayName: 'Tester' });
      expect(res.status).toBe(409);
    });

    it('rejects a bad login with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({ email, password: 'wrong' });
      expect(res.status).toBe(401);
    });

    it('blocks favorites without a token', async () => {
      const res = await request(app).get('/api/favorites');
      expect(res.status).toBe(401);
    });

    it('creates, lists, and removes a favorite', async () => {
      const restaurant = {
        id: 'aurelia',
        name: 'Aurelia',
        address: '18 Hayes',
        coordinates: { latitude: 37.7, longitude: -122.4 },
        rating: 4.9,
        reviewCount: 1284,
        cuisines: ['Italian'],
        priceLevel: 3,
        photoUrl: null,
        isOpenNow: true,
        distanceMeters: null,
        provider: 'mock',
      };

      const create = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${token}`)
        .send({ restaurant, note: 'Anniversary' });
      expect(create.status).toBe(201);
      expect(create.body.note).toBe('Anniversary');

      const list = await request(app).get('/api/favorites').set('Authorization', `Bearer ${token}`);
      expect(list.status).toBe(200);
      expect(list.body).toHaveLength(1);

      const remove = await request(app)
        .delete('/api/favorites/aurelia')
        .set('Authorization', `Bearer ${token}`);
      expect(remove.status).toBe(204);
    });
  });
});
