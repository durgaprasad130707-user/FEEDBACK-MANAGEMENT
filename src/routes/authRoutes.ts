import { Router } from 'express';
import { body } from 'express-validator';
import {
  getAdminSetupStatus,
  getMe,
  googleSync,
  login,
  logout,
  register,
  setupInitialAdmin,
} from '../controllers/authController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Full name must be between 2 and 80 characters.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters long.'),
  ],
  register
);

router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 1 })
      .withMessage('Password is required.'),
  ],
  login
);

router.post('/google', googleSync);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);
router.get('/admin-setup/status', getAdminSetupStatus);
router.post(
  '/admin-setup',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Administrator name must be between 2 and 80 characters.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Administrator password must be at least 8 characters long.'),
  ],
  setupInitialAdmin
);

export default router;
