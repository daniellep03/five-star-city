import type { Request, Response, NextFunction } from 'express';
import type { JournalEntryInput, JournalExport, StarRating } from '@five-star-city/shared';
import { journal } from '../repositories/index.js';
import { requireOwner } from '../middleware/ownership.js';
import { NotFoundError, ValidationError } from '../errors.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function star(value: unknown, field: string): StarRating | null {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) {
    throw new ValidationError(`${field} must be a whole number from 1 to 5.`);
  }
  return n as StarRating;
}

function stringOrNull(value: unknown, field: string, max: number): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new ValidationError(`${field} must be text.`);
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > max) throw new ValidationError(`${field} is too long (max ${max}).`);
  return trimmed;
}

function stringArray(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, max);
}

/**
 * Validates and normalizes a journal entry. Critically, this NEVER reads any
 * latitude/longitude/coordinate field from the body — precise location is never
 * stored — and the visit field is optional and DATE-ONLY (no exact time).
 */
function parseEntry(body: unknown, requireRestaurant: boolean): JournalEntryInput {
  const b = (body ?? {}) as Record<string, unknown>;

  const restaurantId = typeof b.restaurantId === 'string' ? b.restaurantId.trim() : '';
  const restaurantName = typeof b.restaurantName === 'string' ? b.restaurantName.trim() : '';
  if (requireRestaurant && (!restaurantId || !restaurantName)) {
    throw new ValidationError('A restaurantId and restaurantName are required.');
  }

  let visitedDate: string | null = null;
  if (b.visitedDate !== undefined && b.visitedDate !== null && b.visitedDate !== '') {
    const v = String(b.visitedDate);
    // Accept only YYYY-MM-DD. Reject anything carrying a time component.
    if (!DATE_ONLY.test(v)) {
      throw new ValidationError('visitedDate must be a date only (YYYY-MM-DD), with no time.');
    }
    visitedDate = v;
  }

  let wouldReturn: boolean | null = null;
  if (typeof b.wouldReturn === 'boolean') wouldReturn = b.wouldReturn;

  return {
    restaurantId,
    restaurantName,
    personalRating: star(b.personalRating, 'personalRating'),
    privateNotes: stringOrNull(b.privateNotes, 'privateNotes', 4000),
    favoriteDishes: stringArray(b.favoriteDishes, 30),
    photoUrls: stringArray(b.photoUrls, 12),
    visitedDate,
    memories: stringOrNull(b.memories, 'memories', 4000),
    tags: stringArray(b.tags, 20),
    wouldReturn,
    priceNotes: stringOrNull(b.priceNotes, 'priceNotes', 500),
    atmosphereNotes: stringOrNull(b.atmosphereNotes, 'atmosphereNotes', 500),
  };
}

/** GET /api/journal — the signed-in user's own entries only. */
export async function listJournal(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await journal.list(requireOwner(req)));
  } catch (err) {
    next(err);
  }
}

/** POST /api/journal — create a private entry. */
export async function createJournalEntry(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const ownerId = requireOwner(req);
    const entry = await journal.create(ownerId, parseEntry(req.body, true));
    // Note the log carries no notes/coords — only safe identifiers.
    req.log.info(
      { event: 'journal_entry_created', user_id: ownerId, entry_id: entry.id },
      'journal_entry_created',
    );
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/journal/:entryId — update your OWN entry only. */
export async function updateJournalEntry(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const ownerId = requireOwner(req);
    const updated = await journal.update(ownerId, req.params.entryId, parseEntry(req.body, false));
    if (!updated) throw new NotFoundError('Journal entry not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/journal/:entryId — delete one of your OWN entries. */
export async function deleteJournalEntry(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const ownerId = requireOwner(req);
    const removed = await journal.remove(ownerId, req.params.entryId);
    if (!removed) throw new NotFoundError('Journal entry not found.');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/journal — delete the WHOLE journal (privacy control). */
export async function clearJournal(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = requireOwner(req);
    const removed = await journal.clear(ownerId);
    req.log.info(
      { event: 'journal_cleared', user_id: ownerId, removed },
      'journal_cleared',
    );
    res.json({ removed });
  } catch (err) {
    next(err);
  }
}

/** GET /api/journal/export — the owner downloading their own journal data. */
export async function exportJournal(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = requireOwner(req);
    const entries = await journal.list(ownerId);
    const bundle: JournalExport = {
      exportedAt: new Date().toISOString(),
      entryCount: entries.length,
      entries,
    };
    res.setHeader('Content-Disposition', 'attachment; filename="dining-journal.json"');
    res.json(bundle);
  } catch (err) {
    next(err);
  }
}
