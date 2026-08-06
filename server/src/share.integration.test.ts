import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

/**
 * Safe sharing + private invitations (M4) — integration tests.
 *
 * Guarantees: a share payload contains only public restaurant info (no user
 * data); invitations use unguessable tokens, are visible only to the inviter
 * and invited people, and can only be cancelled by their creator.
 */
const app = createApp();

async function registerUser(name: string): Promise<{ token: string; email: string }> {
  const email = `inv_${name}_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret', displayName: name });
  expect(res.status).toBe(201);
  return { token: res.body.token, email };
}

let alice = { token: '', email: '' };
let bob = { token: '', email: '' };
let carol = { token: '', email: '' };

beforeAll(async () => {
  alice = await registerUser('Alice');
  bob = await registerUser('Bob');
  carol = await registerUser('Carol');
});

describe('Safe restaurant share', () => {
  it('returns only public restaurant fields — no user data', async () => {
    const res = await request(app).post('/api/restaurants/aurelia/share');
    expect(res.status).toBe(200);
    const keys = Object.keys(res.body).sort();
    // Exactly the public share fields, nothing user-related.
    expect(keys).toEqual(
      [
        'address',
        'cuisines',
        'menuUrl',
        'name',
        'photoUrl',
        'publicUrl',
        'rating',
        'restaurantId',
        'reviewCount',
        'shareText',
      ].sort(),
    );
    // No location/journal/notes/favorites leak into the payload.
    for (const forbidden of ['latitude', 'longitude', 'note', 'journal', 'favorites', 'userId']) {
      expect(JSON.stringify(res.body)).not.toContain(`"${forbidden}"`);
    }
  });
});

describe('Private invitations', () => {
  let token = '';
  let invitationId = '';

  it('creates a private invitation with an unguessable token', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        restaurantId: 'aurelia',
        restaurantName: 'Aurelia',
        plannedDate: '2027-01-01',
        plannedTime: '19:30',
        inviteeEmails: [bob.email],
        message: 'Dinner?',
      });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('active');
    // Token has real entropy (24 random bytes → ~32 base64url chars).
    expect(res.body.token.length).toBeGreaterThanOrEqual(30);
    token = res.body.token;
    invitationId = res.body.id;
  });

  it('rejects a planned date that is not date-only', async () => {
    const res = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ restaurantId: 'aurelia', restaurantName: 'Aurelia', plannedDate: 'tomorrow', inviteeEmails: [bob.email] });
    expect(res.status).toBe(400);
  });

  it('lets the invited user view it by token', async () => {
    const res = await request(app)
      .get(`/api/invitations/token/${token}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(res.status).toBe(200);
    expect(res.body.restaurantName).toBe('Aurelia');
  });

  it('blocks an uninvited user from viewing it even with the token', async () => {
    const res = await request(app)
      .get(`/api/invitations/token/${token}`)
      .set('Authorization', `Bearer ${carol.token}`);
    expect(res.status).toBe(403);
  });

  it('shows the invitation to the inviter and invitee lists, not to others', async () => {
    const bobList = await request(app).get('/api/invitations').set('Authorization', `Bearer ${bob.token}`);
    expect(bobList.body.some((i: { id: string }) => i.id === invitationId)).toBe(true);

    const carolList = await request(app).get('/api/invitations').set('Authorization', `Bearer ${carol.token}`);
    expect(carolList.body.some((i: { id: string }) => i.id === invitationId)).toBe(false);
  });

  it("blocks a non-inviter from cancelling (IDOR)", async () => {
    const res = await request(app)
      .delete(`/api/invitations/${invitationId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(res.status).toBe(404);
  });

  it('lets the inviter cancel', async () => {
    const res = await request(app)
      .delete(`/api/invitations/${invitationId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
  });
});
