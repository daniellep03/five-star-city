import { Router } from 'express';
import {
  clearJournal,
  createJournalEntry,
  deleteJournalEntry,
  exportJournal,
  listJournal,
  updateJournalEntry,
} from '../controllers/journalController.js';
import { requireAuth } from '../middleware/auth.js';

/**
 * The Dining Journal is entirely private: every route requires authentication
 * and is scoped to the signed-in owner. There is no public read route.
 */
export const journalRoutes = Router();

journalRoutes.use(requireAuth);
journalRoutes.get('/', listJournal);
// `/export` is declared before `/:entryId` so it isn't captured as an id.
journalRoutes.get('/export', exportJournal);
journalRoutes.post('/', createJournalEntry);
journalRoutes.delete('/', clearJournal);
journalRoutes.patch('/:entryId', updateJournalEntry);
journalRoutes.delete('/:entryId', deleteJournalEntry);
