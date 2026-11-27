import { Router } from 'express';
import {
  getAdminDashboard,
  getPublicStats,
  getUserDashboard,
} from '../controllers/dashboardController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import { requireAdmin } from '../middleware/adminMiddleware.ts';

const router = Router();

router.get('/public', getPublicStats);
router.get('/user', requireAuth, getUserDashboard);
router.get('/admin', requireAuth, requireAdmin, getAdminDashboard);

export default router;
