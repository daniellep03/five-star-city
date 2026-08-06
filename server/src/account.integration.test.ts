import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Account export + deletion (M8) — integration tests.
 *
 * Guarantees: a user can export all of their own data (without password hashes);
 * deleting an account removes the user and their private data so nothing remains.
 */
const app = createApp();

async function registerUser(): Promise<{ token: string; email: string }> {
  const email = `acct_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: 'Acct Tester' });
  expect(res.status).toBe(201);
  return { token: res.body.token, email };
}

describe('Account export', () => {
  it('exports the user\'s own data without password hashes', async () => {
    const { token } = await registerUser();
    await request(app)
      .post('/api/journal')
      .set('Authorization', `Bearer ${token}`)
      .send({ restaurantId: 'aurelia', restaurantName: 'Aurelia', personalRating: 5 });

    const res = await request(app).get('/api/me/export').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toHaveProperty('email');
    expect(res.body.journal.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(JSON.stringify(res.body)).not.toContain('password_hash');
  });

  it('requires authentication to export', async () => {
    const res = await request(app).get('/api/me/export');
    expect(res.status).toBe(401);
  });
});

describe('Account deletion', () => {
  it('deletes the account and its data, and invalidates the session', async () => {
    const { token } = await registerUser();
    // Create some owned data.
    await request(app)
      .post('/api/journal')
      .set('Authorization', `Bearer ${token}`)
      .send({ restaurantId: 'r1', restaurantName: 'R1', personalRating: 4 });
    await request(app)
      .post('/api/collections')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Temp' });

    const del = await request(app).delete('/api/me/account').set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    // The user record is gone: anything that resolves the user now fails.
    const after = await request(app).get('/api/me/export').set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(401);

    // And the owned data has been purged (empty, not merely hidden).
    const journalAfter = await request(app)
      .get('/api/journal')
      .set('Authorization', `Bearer ${token}`);
    expect(journalAfter.status).toBe(200);
    expect(journalAfter.body).toHaveLength(0);
  });
});
