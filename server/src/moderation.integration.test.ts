import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Safety: blocking, reporting, moderation (M7) — integration tests.
 *
 * Guarantees: a blocked user can't invite the person who blocked them; anyone
 * can file a report; the moderation queue is admin-only (fail-closed).
 */
const app = createApp();

async function registerUser(name: string): Promise<{ id: string; token: string; email: string }> {
  const email = `mod_${name}_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: name });
  expect(res.status).toBe(201);
  return { id: res.body.user.id, token: res.body.token, email };
}

let alice = { id: '', token: '', email: '' };
let bob = { id: '', token: '', email: '' };

beforeAll(async () => {
  alice = await registerUser('Alice');
  bob = await registerUser('Bob');
});

describe('Blocking', () => {
  it('blocks and unblocks a user', async () => {
    const block = await request(app)
      .post(`/api/users/${alice.id}/block`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(block.status).toBe(204);

    const list = await request(app).get('/api/users/blocked').set('Authorization', `Bearer ${bob.token}`);
    expect(list.body).toContain(alice.id);

    const unblock = await request(app)
      .delete(`/api/users/${alice.id}/block`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(unblock.status).toBe(204);
  });

  it('prevents a blocked user from inviting the blocker', async () => {
    // Bob blocks Alice; Alice then cannot invite Bob.
    await request(app).post(`/api/users/${alice.id}/block`).set('Authorization', `Bearer ${bob.token}`);
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        restaurantId: 'aurelia',
        restaurantName: 'Aurelia',
        plannedDate: '2027-02-02',
        inviteeEmails: [bob.email],
      });
    expect(res.status).toBe(403);
  });
});

describe('Reporting + moderation', () => {
  it('lets any signed-in user file a report', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ targetType: 'review', targetId: 'rev-123', reason: 'Spam' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('open');
  });

  it('validates the report target type', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ targetType: 'spaceship', targetId: 'x', reason: 'y' });
    expect(res.status).toBe(400);
  });

  it('refuses the moderation queue for non-admins (fail-closed)', async () => {
    const res = await request(app).get('/api/admin/reports').set('Authorization', `Bearer ${bob.token}`);
    expect(res.status).toBe(403);
  });

  it('requires auth for the moderation queue', async () => {
    const res = await request(app).get('/api/admin/reports');
    expect(res.status).toBe(401);
  });
});
