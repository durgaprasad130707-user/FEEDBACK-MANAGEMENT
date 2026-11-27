import type { Response } from 'express';
import { validationResult } from 'express-validator';
import {
  createFeedbackEntry,
  deleteFeedbackEntry,
  getFeedbackById,
  getFeedbackForExport,
  getFeedbackList,
  updateFeedbackEntry,
} from '../db/feedback.ts';
import type { AuthRequest } from '../middleware/authMiddleware.ts';

function parsePositiveInt(raw: unknown): number | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export async function createFeedback(req: AuthRequest, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0]?.msg || 'Please verify all feedback fields.',
      details: errors.array(),
    });
  }

  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const { category, serviceName, rating, title, comments, suggestions } =
      req.body as {
        category: string;
        serviceName: string;
        rating: number;
        title: string;
        comments: string;
        suggestions?: string;
      };

    const created = await createFeedbackEntry({
      userId: req.dbUser.id,
      category,
      serviceName,
      rating: Number(rating),
      title,
      comments,
      suggestions: suggestions ?? '',
    });

    return res.status(201).json({
      message: 'Feedback submitted successfully.',
      feedback: created,
    });
  } catch (error) {
    console.error('Create feedback error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to submit feedback right now.' });
  }
}

export async function listFeedback(req: AuthRequest, res: Response) {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const isAdmin = req.dbUser.role === 'admin';
    const ratingNum = req.query.rating ? Number(req.query.rating) : undefined;
    const pageNum = req.query.page ? Number(req.query.page) : 1;
    const limitNum = req.query.limit ? Number(req.query.limit) : 10;
    const sortByRaw = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'newest';
    const sortBy = (
      ['newest', 'oldest', 'highest', 'lowest'].includes(sortByRaw)
        ? sortByRaw
        : 'newest'
    ) as 'newest' | 'oldest' | 'highest' | 'lowest';

    const result = await getFeedbackList({
      userId: isAdmin ? undefined : req.dbUser.id,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category:
        typeof req.query.category === 'string' ? req.query.category : undefined,
      rating:
        ratingNum && !Number.isNaN(ratingNum) ? ratingNum : undefined,
      sentiment:
        typeof req.query.sentiment === 'string'
          ? req.query.sentiment
          : undefined,
      dateFrom:
        typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
      dateTo:
        typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
      sortBy,
      page: Number.isNaN(pageNum) ? 1 : pageNum,
      limit: Number.isNaN(limitNum) ? 10 : limitNum,
    });

    return res.json(result);
  } catch (error) {
    console.error('List feedback error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to retrieve feedback records.' });
  }
}

export async function getFeedbackDetail(req: AuthRequest, res: Response) {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid feedback identifier.' });
  }

  try {
    const item = await getFeedbackById(id);
    if (!item) {
      return res.status(404).json({ error: 'Feedback record not found.' });
    }

    if (req.dbUser.role !== 'admin' && item.userId !== req.dbUser.id) {
      return res
        .status(403)
        .json({ error: 'You do not have permission to view this entry.' });
    }

    return res.json({ feedback: item });
  } catch (error) {
    console.error('Get feedback detail error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to load feedback details.' });
  }
}

export async function updateFeedback(req: AuthRequest, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0]?.msg || 'Please verify updated feedback fields.',
      details: errors.array(),
    });
  }

  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid feedback identifier.' });
  }

  try {
    const existing = await getFeedbackById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Feedback record not found.' });
    }

    if (req.dbUser.role !== 'admin' && existing.userId !== req.dbUser.id) {
      return res
        .status(403)
        .json({ error: 'You can only edit your own feedback entries.' });
    }

    const { category, serviceName, rating, title, comments, suggestions } =
      req.body as {
        category: string;
        serviceName: string;
        rating: number;
        title: string;
        comments: string;
        suggestions?: string;
      };

    const updated = await updateFeedbackEntry(id, {
      category,
      serviceName,
      rating: Number(rating),
      title,
      comments,
      suggestions: suggestions ?? '',
    });

    return res.json({
      message: 'Feedback updated successfully.',
      feedback: updated,
    });
  } catch (error) {
    console.error('Update feedback error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to update feedback entry.' });
  }
}

export async function deleteFeedback(req: AuthRequest, res: Response) {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid feedback identifier.' });
  }

  try {
    const existing = await getFeedbackById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Feedback record not found.' });
    }

    if (req.dbUser.role !== 'admin' && existing.userId !== req.dbUser.id) {
      return res
        .status(403)
        .json({ error: 'You do not have permission to delete this entry.' });
    }

    await deleteFeedbackEntry(id);
    return res.json({ message: 'Feedback deleted successfully.', id });
  } catch (error) {
    console.error('Delete feedback error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to delete feedback entry.' });
  }
}

export async function exportFeedbackCsv(req: AuthRequest, res: Response) {
  try {
    const ratingNum = req.query.rating ? Number(req.query.rating) : undefined;
    const items = await getFeedbackForExport({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category:
        typeof req.query.category === 'string' ? req.query.category : undefined,
      rating:
        ratingNum && !Number.isNaN(ratingNum) ? ratingNum : undefined,
      sentiment:
        typeof req.query.sentiment === 'string'
          ? req.query.sentiment
          : undefined,
      dateFrom:
        typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
      dateTo:
        typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
      sortBy: 'newest',
    });

    const headers = [
      'ID',
      'Submitted By',
      'Email',
      'Category',
      'Service / Product',
      'Rating',
      'Sentiment',
      'Title',
      'Comments',
      'Suggestions',
      'Created At',
    ];

    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...items.map((item) =>
        [
          item.id,
          item.userName ?? '',
          item.userEmail ?? '',
          item.category,
          item.serviceName,
          item.rating,
          item.sentiment,
          item.title,
          item.comments,
          item.suggestions,
          item.createdAt,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    const csvContent = lines.join('\r\n');
    const dateStamp = new Date().toISOString().slice(0, 10);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="feedback-report-${dateStamp}.csv"`
    );
    return res.send(csvContent);
  } catch (error) {
    console.error('Export CSV error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to generate CSV feedback report.' });
  }
}
