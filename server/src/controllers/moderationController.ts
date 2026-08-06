import type { Request, Response, NextFunction } from 'express';
import type { ReportInput, ReportStatus, ReportTargetType } from '@five-star-city/shared';
import { blocks, reports } from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';
import { ValidationError } from '../errors.js';

const TARGET_TYPES: ReportTargetType[] = ['user', 'review', 'photo'];
const STATUSES: ReportStatus[] = ['open', 'reviewed', 'dismissed'];

/** POST /api/users/:id/block — block another user. */
export async function blockUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireOwner(req);
    const target = req.params.id;
    if (target === userId) throw new ValidationError('You cannot block yourself.');
    await blocks.block(userId, target);
    req.log.info({ event: 'user_blocked', user_id: userId }, 'user_blocked');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/users/:id/block — unblock. */
export async function unblockUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireOwner(req);
    await blocks.unblock(userId, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/** GET /api/users/blocked — the ids you've blocked. */
export async function listBlocked(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await blocks.listBlocked(requireOwner(req)));
  } catch (err) {
    next(err);
  }
}

/** POST /api/reports — report a user, review, or photo for moderation. */
export async function createReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireOwner(req);
    const b = (req.body ?? {}) as Record<string, unknown>;
    const targetType = b.targetType as ReportTargetType;
    const targetId = typeof b.targetId === 'string' ? b.targetId.trim() : '';
    const reason = typeof b.reason === 'string' ? b.reason.trim() : '';
    if (!TARGET_TYPES.includes(targetType)) {
      throw new ValidationError('targetType must be user, review, or photo.');
    }
    if (!targetId) throw new ValidationError('A targetId is required.');
    if (!reason) throw new ValidationError('A reason is required.');
    if (reason.length > 1000) throw new ValidationError('Reason is too long (max 1000).');

    const input: ReportInput = { targetType, targetId, reason };
    const report = await reports.create(userId, input);
    req.log.info(
      { event: 'report_created', user_id: userId, target_type: targetType },
      'report_created',
    );
    res.status(201).json(report);
  } catch (err) {
    next(err);
  }
}

/** GET /api/admin/reports?status= — moderation queue (admin only). */
export async function listReports(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = (req.query.status as string) || 'open';
    const filter = STATUSES.includes(status as ReportStatus) || status === 'all' ? status : 'open';
    res.json(await reports.listByStatus(filter as ReportStatus | 'all'));
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/admin/reports/:id — set a report's status (admin only). */
export async function updateReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = (req.body?.status as ReportStatus) ?? 'reviewed';
    if (!STATUSES.includes(status)) throw new ValidationError('Invalid status.');
    const updated = await reports.updateStatus(req.params.id, status);
    if (!updated) throw new ValidationError('Report not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}
