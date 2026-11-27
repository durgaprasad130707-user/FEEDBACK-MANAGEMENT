import { Router } from 'express';
import {
  getCategories,
  getRatings,
  getSummary,
  getTrends,
} from '../controllers/analyticsController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import { requireAdmin } from '../middleware/adminMiddleware.ts';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/summary', getSummary);
router.get('/ratings', getRatings);
router.get('/categories', getCategories);
router.get('/trends', getTrends);

export default router;
