import type { Response } from 'express';
import {
  getAnalyticsCategories,
  getAnalyticsRatings,
  getAnalyticsSummary,
  getAnalyticsTrends,
} from '../db/feedback.ts';
import type { AuthRequest } from '../middleware/authMiddleware.ts';

export async function getSummary(_req: AuthRequest, res: Response) {
  try {
    const summary = await getAnalyticsSummary();
    return res.json(summary);
  } catch (error) {
    console.error('Analytics summary error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load analytics summary.' });
  }
}

export async function getRatings(_req: AuthRequest, res: Response) {
  try {
    const ratings = await getAnalyticsRatings();
    return res.json({ ratings });
  } catch (error) {
    console.error('Analytics ratings error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load rating distribution.' });
  }
}

export async function getCategories(_req: AuthRequest, res: Response) {
  try {
    const categories = await getAnalyticsCategories();
    return res.json({ categories });
  } catch (error) {
    console.error('Analytics categories error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load category breakdown.' });
  }
}

export async function getTrends(_req: AuthRequest, res: Response) {
  try {
    const trends = await getAnalyticsTrends();
    return res.json({ trends });
  } catch (error) {
    console.error('Analytics trends error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load feedback trends.' });
  }
}
