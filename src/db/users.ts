import crypto from 'crypto';
import { and, count, eq, gt } from 'drizzle-orm';
import { db } from './index.ts';
import { users, userSessions, type UserRecord } from './schema.ts';

const OWNER_ADMIN_EMAIL = 'durgaprasad130707@gmail.com';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function getOrCreateFirebaseUser(
  uid: string,
  email: string,
  displayName?: string
): Promise<UserRecord> {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const resolvedName =
      displayName && displayName.trim().length > 0
        ? displayName.trim()
        : normalizedEmail.split('@')[0];

    // Check if an existing user already owns this email (e.g. local registration)
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingByEmail.length > 0) {
      const existing = existingByEmail[0];
      const nextRole =
        normalizedEmail === OWNER_ADMIN_EMAIL ? 'admin' : existing.role;
      const updated = await db
        .update(users)
        .set({
          uid,
          role: nextRole,
          name: existing.name || resolvedName,
        })
        .where(eq(users.id, existing.id))
        .returning();
      return updated[0];
    }

    const defaultRole =
      normalizedEmail === OWNER_ADMIN_EMAIL ? 'admin' : 'user';

    const result = await db
      .insert(users)
      .values({
        uid,
        name: resolvedName,
        email: normalizedEmail,
        role: defaultRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          name: resolvedName,
          ...(normalizedEmail === OWNER_ADMIN_EMAIL ? { role: 'admin' } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in getOrCreateFirebaseUser:', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  try {
    const normalized = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, normalized))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in findUserByEmail:', error);
    throw new Error('Unable to retrieve account information.', { cause: error });
  }
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  try {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in findUserById:', error);
    throw new Error('Unable to retrieve account information.', { cause: error });
  }
}

export async function createLocalUser(params: {
  name: string;
  email: string;
  passwordHash: string;
  role?: 'user' | 'admin';
}): Promise<UserRecord> {
  try {
    const normalizedEmail = params.email.trim().toLowerCase();
    const localUid = `local_${crypto.randomUUID()}`;
    const result = await db
      .insert(users)
      .values({
        uid: localUid,
        name: params.name.trim(),
        email: normalizedEmail,
        passwordHash: params.passwordHash,
        role: params.role ?? 'user',
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database error in createLocalUser:', error);
    throw new Error('Unable to create user account.', { cause: error });
  }
}

export async function countAllAdmins(): Promise<number> {
  try {
    const rows = await db
      .select({ total: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    return Number(rows[0]?.total ?? 0);
  } catch (error) {
    console.error('Database error in countAllAdmins:', error);
    throw new Error('Unable to check administrator setup status.', {
      cause: error,
    });
  }
}

export async function countAllUsers(): Promise<number> {
  try {
    const rows = await db.select({ total: count() }).from(users);
    return Number(rows[0]?.total ?? 0);
  } catch (error) {
    console.error('Database error in countAllUsers:', error);
    throw new Error('Unable to count users.', { cause: error });
  }
}

export async function createSession(userId: number): Promise<string> {
  try {
    const rawToken = `fms_${crypto.randomBytes(32).toString('hex')}`;
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await db.insert(userSessions).values({
      tokenHash,
      userId,
      expiresAt,
    });

    return rawToken;
  } catch (error) {
    console.error('Database error in createSession:', error);
    throw new Error('Unable to create authenticated session.', { cause: error });
  }
}

export async function findUserBySessionToken(
  rawToken: string
): Promise<UserRecord | null> {
  try {
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const rows = await db
      .select({
        user: users,
      })
      .from(userSessions)
      .innerJoin(users, eq(userSessions.userId, users.id))
      .where(
        and(
          eq(userSessions.tokenHash, tokenHash),
          gt(userSessions.expiresAt, now)
        )
      )
      .limit(1);

    return rows[0]?.user ?? null;
  } catch (error) {
    console.error('Database error in findUserBySessionToken:', error);
    throw new Error('Unable to verify session token.', { cause: error });
  }
}

export async function revokeSession(rawToken: string): Promise<void> {
  try {
    const tokenHash = hashSessionToken(rawToken);
    await db
      .delete(userSessions)
      .where(eq(userSessions.tokenHash, tokenHash));
  } catch (error) {
    console.error('Database error in revokeSession:', error);
    throw new Error('Unable to sign out session.', { cause: error });
  }
}
