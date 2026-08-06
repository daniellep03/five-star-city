import type { Request, Response, NextFunction } from 'express';
import { searchHistory } from '../repositories/index.js';
import { UnauthorizedError } from '../errors.js';

export async function listSearchHistory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.userId) throw new UnauthorizedError();
    res.json(await searchHistory.list(req.userId, 20));
  } catch (err) {
    next(err);
  }
}
