import type { Request, Response } from 'express';
import {
  getAdminDashboardStats,
  getPublicOverviewStats,
  getUserDashboardStats,
} from '../db/feedback.ts';
import type { AuthRequest } from '../middleware/authMiddleware.ts';

export async function getPublicStats(_req: Request, res: Response) {
  try {
    const stats = await getPublicOverviewStats();
    return res.json(stats);
  } catch (error) {
    console.error('Public stats controller error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load platform overview statistics.' });
  }
}

export async function getUserDashboard(req: AuthRequest, res: Response) {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const data = await getUserDashboardStats(req.dbUser.id);
    return res.json(data);
  } catch (error) {
    console.error('User dashboard controller error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load your dashboard metrics.' });
  }
}

export async function getAdminDashboard(_req: AuthRequest, res: Response) {
  try {
    const data = await getAdminDashboardStats();
    return res.json(data);
  } catch (error) {
    console.error('Admin dashboard controller error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load administrator dashboard.' });
  }
}
