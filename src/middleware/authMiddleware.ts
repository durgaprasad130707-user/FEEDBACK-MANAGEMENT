import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  findUserBySessionToken,
  getOrCreateFirebaseUser,
} from '../db/users.ts';
import type { UserRecord } from '../db/schema.ts';

export interface AuthRequest extends Request {
  dbUser?: UserRecord;
  authToken?: string;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ error: 'Authentication required. Please sign in to continue.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res
      .status(401)
      .json({ error: 'Authentication required. Please sign in to continue.' });
  }

  try {
    // 1. Check server-issued local session tokens first
    if (token.startsWith('fms_')) {
      const sessionUser = await findUserBySessionToken(token);
      if (!sessionUser) {
        return res
          .status(401)
          .json({ error: 'Your session has expired. Please sign in again.' });
      }
      req.dbUser = sessionUser;
      req.authToken = token;
      return next();
    }

    // 2. Otherwise verify Firebase ID Token via Firebase Admin SDK
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) {
      return res
        .status(401)
        .json({ error: 'Authenticated account must have a verified email.' });
    }

    const dbUser = await getOrCreateFirebaseUser(
      decoded.uid,
      decoded.email,
      typeof decoded.name === 'string' ? decoded.name : undefined
    );

    req.dbUser = dbUser;
    req.authToken = token;
    return next();
  } catch (error) {
    console.error('Authentication verification failed:', error);
    return res
      .status(401)
      .json({ error: 'Invalid or expired authentication credentials.' });
  }
};
