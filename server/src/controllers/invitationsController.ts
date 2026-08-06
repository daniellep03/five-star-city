import type { Request, Response, NextFunction } from 'express';
import type { InvitationInput } from '@five-star-city/shared';
import { blocks, invitations, users } from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';
import { ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from '../errors.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIME_ONLY = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function parseInvitationInput(body: unknown): InvitationInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const restaurantId = typeof b.restaurantId === 'string' ? b.restaurantId.trim() : '';
  const restaurantName = typeof b.restaurantName === 'string' ? b.restaurantName.trim() : '';
  if (!restaurantId || !restaurantName) {
    throw new ValidationError('A restaurantId and restaurantName are required.');
  }

  const plannedDate = typeof b.plannedDate === 'string' ? b.plannedDate : '';
  if (!DATE_ONLY.test(plannedDate)) {
    throw new ValidationError('plannedDate must be a date (YYYY-MM-DD).');
  }

  let plannedTime: string | null = null;
  if (b.plannedTime !== undefined && b.plannedTime !== null && b.plannedTime !== '') {
    const t = String(b.plannedTime);
    if (!TIME_ONLY.test(t)) throw new ValidationError('plannedTime must be HH:MM (24-hour).');
    plannedTime = t;
  }

  const rawEmails = Array.isArray(b.inviteeEmails) ? b.inviteeEmails : [];
  const inviteeEmails = rawEmails
    .filter((e): e is string => typeof e === 'string')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (inviteeEmails.length === 0) {
    throw new ValidationError('Invite at least one person by email.');
  }
  if (inviteeEmails.length > 20) throw new ValidationError('You can invite up to 20 people.');
  for (const e of inviteeEmails) {
    if (!EMAIL.test(e)) throw new ValidationError(`"${e}" is not a valid email address.`);
  }

  const message =
    typeof b.message === 'string' && b.message.trim() ? b.message.trim().slice(0, 1000) : null;

  return { restaurantId, restaurantName, plannedDate, plannedTime, message, inviteeEmails };
}

/** POST /api/invitations — create a private invitation with an unguessable token. */
export async function createInvitation(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const input = parseInvitationInput(req.body);

    // A blocked user cannot invite the person who blocked them: drop any invitee
    // (matched by email → user id) who has blocked the inviter.
    const allowed: string[] = [];
    for (const email of input.inviteeEmails) {
      const invitee = await users.findByEmail(email);
      if (invitee && (await blocks.isBlocked(invitee.id, userId))) continue;
      allowed.push(email);
    }
    if (allowed.length === 0) {
      throw new ForbiddenError('None of the invited people can receive this invitation.');
    }
    input.inviteeEmails = allowed;

    const user = await users.findById(userId);
    const inv = await invitations.create(userId, user?.displayName ?? 'A friend', input);
    req.log.info(
      { event: 'invitation_created', user_id: userId, invitation_id: inv.id },
      'invitation_created',
    );
    res.status(201).json(inv);
  } catch (err) {
    next(err);
  }
}

/** GET /api/invitations — invitations you sent or were invited to. */
export async function listInvitations(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const user = await users.findById(userId);
    if (!user) throw new UnauthorizedError();
    res.json(await invitations.listForUser(userId, user.email));
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/invitations/token/:token — view a private invitation via its link.
 * Requires being signed in AND being a party to the invitation (the inviter or
 * an invited email). Even with the token, an unrelated user cannot view it.
 */
export async function getInvitationByToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const user = await users.findById(userId);
    if (!user) throw new UnauthorizedError();
    const inv = await invitations.getByToken(req.params.token);
    if (!inv) throw new NotFoundError('Invitation not found.');
    // A blocked user cannot access the inviter's shared private content.
    if (await blocks.isBlocked(inv.inviterId, userId)) {
      throw new ForbiddenError('This invitation is not available to you.');
    }
    const isParty =
      inv.inviterId === userId || inv.inviteeEmails.includes(user.email.toLowerCase());
    if (!isParty) throw new ForbiddenError('This invitation is not for you.');
    res.json(inv);
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/invitations/:id — cancel an invitation you created. */
export async function cancelInvitation(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = requireOwner(req);
    const cancelled = await invitations.cancel(userId, req.params.id);
    if (!cancelled) throw new NotFoundError('Invitation not found.');
    res.json(cancelled);
  } catch (err) {
    next(err);
  }
}
