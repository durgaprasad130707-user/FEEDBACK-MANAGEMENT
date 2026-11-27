import { Router } from 'express';
import { body } from 'express-validator';
import {
  createFeedback,
  deleteFeedback,
  exportFeedbackCsv,
  getFeedbackDetail,
  listFeedback,
  updateFeedback,
} from '../controllers/feedbackController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import { requireAdmin } from '../middleware/adminMiddleware.ts';
import { FEEDBACK_CATEGORIES } from '../types/feedback.ts';

const router = Router();

const feedbackValidation = [
  body('category')
    .trim()
    .isIn([...FEEDBACK_CATEGORIES])
    .withMessage('Please select a valid feedback category.'),
  body('serviceName')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Service or product name must be between 2 and 120 characters.'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5.'),
  body('title')
    .trim()
    .isLength({ min: 3, max: 140 })
    .withMessage('Feedback title must be between 3 and 140 characters.'),
  body('comments')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Comments must be between 10 and 2000 characters.'),
  body('suggestions')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1500 })
    .withMessage('Suggestions cannot exceed 1500 characters.'),
];

router.get('/export/csv', requireAuth, requireAdmin, exportFeedbackCsv);
router.post('/', requireAuth, feedbackValidation, createFeedback);
router.get('/', requireAuth, listFeedback);
router.get('/:id', requireAuth, getFeedbackDetail);
router.put('/:id', requireAuth, feedbackValidation, updateFeedback);
router.delete('/:id', requireAuth, deleteFeedback);

export default router;
