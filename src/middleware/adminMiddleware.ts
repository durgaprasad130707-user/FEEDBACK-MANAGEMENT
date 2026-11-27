import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './authMiddleware.ts';

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.dbUser.role !== 'admin') {
    return res
      .status(403)
      .json({ error: 'Administrator privileges are required for this action.' });
  }
  return next();
};
