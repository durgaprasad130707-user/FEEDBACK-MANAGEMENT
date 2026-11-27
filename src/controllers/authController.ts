import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  countAllAdmins,
  createLocalUser,
  createSession,
  findUserByEmail,
  getOrCreateFirebaseUser,
  revokeSession,
} from '../db/users.ts';
import type { AuthRequest } from '../middleware/authMiddleware.ts';
import type { UserRecord } from '../db/schema.ts';

function serializeUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function register(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0]?.msg || 'Invalid registration input.',
      details: errors.array(),
    });
  }

  try {
    const { name, email, password } = req.body as {
      name: string;
      email: string;
      password: string;
    };

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email address already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Public registration strictly creates standard 'user' accounts
    const user = await createLocalUser({
      name,
      email,
      passwordHash,
      role: 'user',
    });

    const token = await createSession(user.id);
    return res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Register controller error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to complete registration. Please try again.' });
  }
}

export async function login(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0]?.msg || 'Invalid login credentials.',
      details: errors.array(),
    });
  }

  try {
    const { email, password, portal } = req.body as {
      email: string;
      password: string;
      portal?: 'user' | 'admin';
    };

    const user = await findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return res
        .status(401)
        .json({ error: 'Invalid email address or password.' });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res
        .status(401)
        .json({ error: 'Invalid email address or password.' });
    }

    if (portal === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        error: 'This account does not have administrator access.',
      });
    }

    const token = await createSession(user.id);
    return res.json({
      message: 'Signed in successfully.',
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Login controller error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to sign in right now. Please try again.' });
  }
}

export async function googleSync(req: Request, res: Response) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Google ID token.' });
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email) {
      return res
        .status(400)
        .json({ error: 'Google account must provide a verified email.' });
    }

    const user = await getOrCreateFirebaseUser(
      decoded.uid,
      decoded.email,
      typeof decoded.name === 'string' ? decoded.name : undefined
    );

    const { portal } = (req.body ?? {}) as { portal?: 'user' | 'admin' };
    if (portal === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        error: 'This Google account does not have administrator access.',
      });
    }

    return res.json({
      message: 'Signed in with Google.',
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Google auth sync error:', error);
    return res
      .status(401)
      .json({ error: 'Unable to verify Google Sign-In credentials.' });
  }
}

export async function logout(req: AuthRequest, res: Response) {
  try {
    if (req.authToken && req.authToken.startsWith('fms_')) {
      await revokeSession(req.authToken);
    }
    return res.json({ message: 'Signed out successfully.' });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({ error: 'Unable to sign out.' });
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }
  return res.json({ user: serializeUser(req.dbUser) });
}

export async function getAdminSetupStatus(_req: Request, res: Response) {
  try {
    const adminCount = await countAllAdmins();
    const setupKeyConfigured = Boolean(
      process.env.ADMIN_SETUP_KEY && process.env.ADMIN_SETUP_KEY.trim().length > 0
    );
    return res.json({
      canSetup: adminCount === 0 || setupKeyConfigured,
      hasPasswordAdmin: adminCount > 0,
      requiresSetupKey: setupKeyConfigured,
    });
  } catch (error) {
    console.error('Admin setup status error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to inspect administrator setup status.' });
  }
}

export async function setupInitialAdmin(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0]?.msg || 'Invalid administrator setup details.',
      details: errors.array(),
    });
  }

  try {
    const { name, email, password, setupKey } = req.body as {
      name: string;
      email: string;
      password: string;
      setupKey?: string;
    };

    const configuredKey = (process.env.ADMIN_SETUP_KEY ?? '').trim();
    const existingAdmins = await countAllAdmins();

    if (configuredKey.length > 0) {
      if (!setupKey || !timingSafeCompare(setupKey.trim(), configuredKey)) {
        return res.status(403).json({
          error: 'Invalid administrator setup key.',
        });
      }
    } else if (existingAdmins > 0) {
      return res.status(403).json({
        error:
          'Initial administrator setup is already completed. Public admin registration is disabled.',
      });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email address already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const adminUser = await createLocalUser({
      name,
      email,
      passwordHash,
      role: 'admin',
    });

    const token = await createSession(adminUser.id);
    return res.status(201).json({
      message: 'Administrator account created successfully.',
      token,
      user: serializeUser(adminUser),
    });
  } catch (error) {
    console.error('Admin setup error:', error);
    return res
      .status(500)
      .json({ error: 'Unable to complete administrator setup.' });
  }
}
