import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from './index.ts';
import { feedback, users } from './schema.ts';
import {
  classifySentiment,
  type AdminDashboardData,
  type AnalyticsSummaryData,
  type CategoryDistributionItem,
  type FeedbackItem,
  type PaginatedFeedbackResponse,
  type PublicStatsData,
  type RatingsDistributionItem,
  type SentimentLabel,
  type TrendPoint,
  type UserDashboardData,
} from '../types/feedback.ts';

function mapRowToFeedbackItem(row: {
  id: number;
  userId: number;
  userName?: string | null;
  userEmail?: string | null;
  category: string;
  serviceName: string;
  rating: number;
  title: string;
  comments: string;
  suggestions: string;
  sentiment: string;
  createdAt: Date;
  updatedAt: Date;
}): FeedbackItem {
  return {
    id: row.id,
    userId: row.userId,
    userName: row.userName ?? undefined,
    userEmail: row.userEmail ?? undefined,
    category: row.category,
    serviceName: row.serviceName,
    rating: row.rating,
    title: row.title,
    comments: row.comments,
    suggestions: row.suggestions,
    sentiment: row.sentiment as SentimentLabel,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createFeedbackEntry(input: {
  userId: number;
  category: string;
  serviceName: string;
  rating: number;
  title: string;
  comments: string;
  suggestions: string;
}): Promise<FeedbackItem> {
  try {
    const sentiment = classifySentiment(input.rating);
    const inserted = await db
      .insert(feedback)
      .values({
        userId: input.userId,
        category: input.category.trim(),
        serviceName: input.serviceName.trim(),
        rating: input.rating,
        title: input.title.trim(),
        comments: input.comments.trim(),
        suggestions: input.suggestions.trim(),
        sentiment,
      })
      .returning();

    const row = inserted[0];
    const authorRows = await db
      .select({ name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, row.userId))
      .limit(1);

    return mapRowToFeedbackItem({
      ...row,
      userName: authorRows[0]?.name,
      userEmail: authorRows[0]?.email,
    });
  } catch (error) {
    console.error('Database error in createFeedbackEntry:', error);
    throw new Error('Unable to save feedback submission.', { cause: error });
  }
}

export interface FeedbackQueryFilters {
  userId?: number;
  search?: string;
  category?: string;
  rating?: number;
  sentiment?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'newest' | 'oldest' | 'highest' | 'lowest';
  page?: number;
  limit?: number;
}

function buildFeedbackWhereConditions(filters: FeedbackQueryFilters): SQL[] {
  const conditions: SQL[] = [];

  if (typeof filters.userId === 'number') {
    conditions.push(eq(feedback.userId, filters.userId));
  }
  if (filters.category && filters.category !== 'all') {
    conditions.push(eq(feedback.category, filters.category));
  }
  if (typeof filters.rating === 'number' && filters.rating >= 1 && filters.rating <= 5) {
    conditions.push(eq(feedback.rating, filters.rating));
  }
  if (filters.sentiment && filters.sentiment !== 'all') {
    conditions.push(eq(feedback.sentiment, filters.sentiment));
  }
  if (filters.dateFrom) {
    const start = new Date(`${filters.dateFrom}T00:00:00.000Z`);
    if (!Number.isNaN(start.getTime())) {
      conditions.push(gte(feedback.createdAt, start));
    }
  }
  if (filters.dateTo) {
    const end = new Date(`${filters.dateTo}T23:59:59.999Z`);
    if (!Number.isNaN(end.getTime())) {
      conditions.push(lte(feedback.createdAt, end));
    }
  }
  if (filters.search && filters.search.trim().length > 0) {
    const pattern = `%${filters.search.trim()}%`;
    const searchExpr = or(
      ilike(feedback.title, pattern),
      ilike(feedback.serviceName, pattern),
      ilike(feedback.comments, pattern),
      ilike(feedback.suggestions, pattern),
      ilike(feedback.category, pattern),
      ilike(users.name, pattern),
      ilike(users.email, pattern)
    );
    if (searchExpr) {
      conditions.push(searchExpr);
    }
  }

  return conditions;
}

function resolveSortOrder(sortBy?: string) {
  switch (sortBy) {
    case 'oldest':
      return asc(feedback.createdAt);
    case 'highest':
      return desc(feedback.rating);
    case 'lowest':
      return asc(feedback.rating);
    case 'newest':
    default:
      return desc(feedback.createdAt);
  }
}

export async function getFeedbackList(
  filters: FeedbackQueryFilters
): Promise<PaginatedFeedbackResponse> {
  try {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 10));
    const offset = (page - 1) * limit;

    const conditions = buildFeedbackWhereConditions(filters);
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const totalRows = await db
      .select({ total: count() })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .where(whereClause);

    const total = Number(totalRows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const rows = await db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        userName: users.name,
        userEmail: users.email,
        category: feedback.category,
        serviceName: feedback.serviceName,
        rating: feedback.rating,
        title: feedback.title,
        comments: feedback.comments,
        suggestions: feedback.suggestions,
        sentiment: feedback.sentiment,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt,
      })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .where(whereClause)
      .orderBy(resolveSortOrder(filters.sortBy), desc(feedback.id))
      .limit(limit)
      .offset(offset);

    return {
      items: rows.map(mapRowToFeedbackItem),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  } catch (error) {
    console.error('Database error in getFeedbackList:', error);
    throw new Error('Unable to load feedback records.', { cause: error });
  }
}

export async function getFeedbackForExport(
  filters: FeedbackQueryFilters
): Promise<FeedbackItem[]> {
  try {
    const conditions = buildFeedbackWhereConditions(filters);
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        userName: users.name,
        userEmail: users.email,
        category: feedback.category,
        serviceName: feedback.serviceName,
        rating: feedback.rating,
        title: feedback.title,
        comments: feedback.comments,
        suggestions: feedback.suggestions,
        sentiment: feedback.sentiment,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt,
      })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .where(whereClause)
      .orderBy(resolveSortOrder(filters.sortBy), desc(feedback.id))
      .limit(2000);

    return rows.map(mapRowToFeedbackItem);
  } catch (error) {
    console.error('Database error in getFeedbackForExport:', error);
    throw new Error('Unable to export feedback records.', { cause: error });
  }
}

export async function getFeedbackById(id: number): Promise<FeedbackItem | null> {
  try {
    const rows = await db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        userName: users.name,
        userEmail: users.email,
        category: feedback.category,
        serviceName: feedback.serviceName,
        rating: feedback.rating,
        title: feedback.title,
        comments: feedback.comments,
        suggestions: feedback.suggestions,
        sentiment: feedback.sentiment,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt,
      })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .where(eq(feedback.id, id))
      .limit(1);

    return rows[0] ? mapRowToFeedbackItem(rows[0]) : null;
  } catch (error) {
    console.error('Database error in getFeedbackById:', error);
    throw new Error('Unable to retrieve feedback details.', { cause: error });
  }
}

export async function updateFeedbackEntry(
  id: number,
  input: {
    category: string;
    serviceName: string;
    rating: number;
    title: string;
    comments: string;
    suggestions: string;
  }
): Promise<FeedbackItem | null> {
  try {
    const sentiment = classifySentiment(input.rating);
    const updated = await db
      .update(feedback)
      .set({
        category: input.category.trim(),
        serviceName: input.serviceName.trim(),
        rating: input.rating,
        title: input.title.trim(),
        comments: input.comments.trim(),
        suggestions: input.suggestions.trim(),
        sentiment,
        updatedAt: new Date(),
      })
      .where(eq(feedback.id, id))
      .returning();

    if (!updated[0]) return null;
    return await getFeedbackById(updated[0].id);
  } catch (error) {
    console.error('Database error in updateFeedbackEntry:', error);
    throw new Error('Unable to update feedback entry.', { cause: error });
  }
}

export async function deleteFeedbackEntry(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(feedback)
      .where(eq(feedback.id, id))
      .returning({ id: feedback.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database error in deleteFeedbackEntry:', error);
    throw new Error('Unable to delete feedback entry.', { cause: error });
  }
}

export async function getUserDashboardStats(
  userId: number
): Promise<UserDashboardData> {
  try {
    const rows = await db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        userName: users.name,
        userEmail: users.email,
        category: feedback.category,
        serviceName: feedback.serviceName,
        rating: feedback.rating,
        title: feedback.title,
        comments: feedback.comments,
        suggestions: feedback.suggestions,
        sentiment: feedback.sentiment,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt,
      })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .where(eq(feedback.userId, userId))
      .orderBy(desc(feedback.createdAt), desc(feedback.id));

    const items = rows.map(mapRowToFeedbackItem);
    const totalSubmitted = items.length;
    const sumRating = items.reduce((acc, item) => acc + item.rating, 0);
    const averageRating =
      totalSubmitted > 0 ? Number((sumRating / totalSubmitted).toFixed(2)) : 0;

    let positiveCount = 0;
    let neutralCount = 0;
    let negativeCount = 0;
    const categoryCounts = new Map<string, number>();

    for (const item of items) {
      if (item.sentiment === 'Positive') positiveCount++;
      else if (item.sentiment === 'Neutral') neutralCount++;
      else negativeCount++;
      categoryCounts.set(
        item.category,
        (categoryCounts.get(item.category) ?? 0) + 1
      );
    }

    let topCategory: string | null = null;
    let maxCatCount = 0;
    for (const [cat, c] of categoryCounts.entries()) {
      if (c > maxCatCount) {
        maxCatCount = c;
        topCategory = cat;
      }
    }

    return {
      totalSubmitted,
      averageRating,
      positiveCount,
      neutralCount,
      negativeCount,
      topCategory,
      recentFeedback: items.slice(0, 4),
      allFeedback: items,
    };
  } catch (error) {
    console.error('Database error in getUserDashboardStats:', error);
    throw new Error('Unable to load user dashboard statistics.', {
      cause: error,
    });
  }
}

export async function getAdminDashboardStats(): Promise<AdminDashboardData> {
  try {
    const [userCountRow] = await db.select({ total: count() }).from(users);
    const totalUsers = Number(userCountRow?.total ?? 0);

    const [fbAgg] = await db
      .select({
        totalFeedback: count(),
        avgRating: sql<string>`COALESCE(AVG(${feedback.rating}), 0)`,
        positiveCount: sql<number>`COUNT(*) FILTER (WHERE ${feedback.sentiment} = 'Positive')`,
        neutralCount: sql<number>`COUNT(*) FILTER (WHERE ${feedback.sentiment} = 'Neutral')`,
        negativeCount: sql<number>`COUNT(*) FILTER (WHERE ${feedback.sentiment} = 'Negative')`,
      })
      .from(feedback);

    const totalFeedback = Number(fbAgg?.totalFeedback ?? 0);
    const averageRating = Number(Number(fbAgg?.avgRating ?? 0).toFixed(2));
    const positiveCount = Number(fbAgg?.positiveCount ?? 0);
    const neutralCount = Number(fbAgg?.neutralCount ?? 0);
    const negativeCount = Number(fbAgg?.negativeCount ?? 0);

    const pct = (part: number) =>
      totalFeedback > 0 ? Number(((part / totalFeedback) * 100).toFixed(1)) : 0;

    const recentRows = await db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        userName: users.name,
        userEmail: users.email,
        category: feedback.category,
        serviceName: feedback.serviceName,
        rating: feedback.rating,
        title: feedback.title,
        comments: feedback.comments,
        suggestions: feedback.suggestions,
        sentiment: feedback.sentiment,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt,
      })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .orderBy(desc(feedback.createdAt), desc(feedback.id))
      .limit(6);

    const catRows = await db
      .select({
        category: feedback.category,
        count: count(),
        avgRating: sql<string>`COALESCE(AVG(${feedback.rating}), 0)`,
      })
      .from(feedback)
      .groupBy(feedback.category)
      .orderBy(desc(count()));

    return {
      totalUsers,
      totalFeedback,
      averageRating,
      positiveCount,
      neutralCount,
      negativeCount,
      positivePercent: pct(positiveCount),
      neutralPercent: pct(neutralCount),
      negativePercent: pct(negativeCount),
      recentFeedback: recentRows.map(mapRowToFeedbackItem),
      categorySummary: catRows.map((c) => ({
        category: c.category,
        count: Number(c.count),
        avgRating: Number(Number(c.avgRating).toFixed(2)),
      })),
    };
  } catch (error) {
    console.error('Database error in getAdminDashboardStats:', error);
    throw new Error('Unable to load administrator dashboard statistics.', {
      cause: error,
    });
  }
}

export async function getPublicOverviewStats(): Promise<PublicStatsData> {
  try {
    const [userCountRow] = await db.select({ total: count() }).from(users);
    const [fbAgg] = await db
      .select({
        totalFeedback: count(),
        avgRating: sql<string>`COALESCE(AVG(${feedback.rating}), 0)`,
        positiveCount: sql<number>`COUNT(*) FILTER (WHERE ${feedback.sentiment} = 'Positive')`,
        categoriesCovered: sql<number>`COUNT(DISTINCT ${feedback.category})`,
      })
      .from(feedback);

    const totalFeedback = Number(fbAgg?.totalFeedback ?? 0);
    const positiveCount = Number(fbAgg?.positiveCount ?? 0);

    const highlights = await db
      .select({
        id: feedback.id,
        category: feedback.category,
        serviceName: feedback.serviceName,
        rating: feedback.rating,
        title: feedback.title,
        comments: feedback.comments,
        sentiment: feedback.sentiment,
        authorName: users.name,
        createdAt: feedback.createdAt,
      })
      .from(feedback)
      .innerJoin(users, eq(feedback.userId, users.id))
      .orderBy(desc(feedback.createdAt), desc(feedback.id))
      .limit(4);

    return {
      totalFeedback,
      totalUsers: Number(userCountRow?.total ?? 0),
      averageRating: Number(Number(fbAgg?.avgRating ?? 0).toFixed(2)),
      positivePercent:
        totalFeedback > 0
          ? Number(((positiveCount / totalFeedback) * 100).toFixed(1))
          : 0,
      categoriesCovered: Number(fbAgg?.categoriesCovered ?? 0),
      recentHighlights: highlights.map((h) => ({
        id: h.id,
        category: h.category,
        serviceName: h.serviceName,
        rating: h.rating,
        title: h.title,
        comments: h.comments,
        sentiment: h.sentiment as SentimentLabel,
        authorName: h.authorName,
        createdAt: h.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('Database error in getPublicOverviewStats:', error);
    throw new Error('Unable to load overview statistics.', { cause: error });
  }
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummaryData> {
  try {
    const adminStats = await getAdminDashboardStats();

    const serviceRows = await db
      .select({
        serviceName: feedback.serviceName,
        category: feedback.category,
        avgRating: sql<string>`COALESCE(AVG(${feedback.rating}), 0)`,
        count: count(),
      })
      .from(feedback)
      .groupBy(feedback.serviceName, feedback.category);

    const mapped = serviceRows.map((s) => ({
      serviceName: s.serviceName,
      category: s.category,
      avgRating: Number(Number(s.avgRating).toFixed(2)),
      count: Number(s.count),
    }));

    const topRatedServices = [...mapped]
      .sort((a, b) => b.avgRating - a.avgRating || b.count - a.count)
      .slice(0, 5);

    const attentionServices = [...mapped]
      .filter((s) => s.avgRating <= 3.5)
      .sort((a, b) => a.avgRating - b.avgRating || b.count - a.count)
      .slice(0, 5);

    return {
      totalFeedback: adminStats.totalFeedback,
      totalUsers: adminStats.totalUsers,
      averageRating: adminStats.averageRating,
      sentiment: {
        positive: adminStats.positiveCount,
        neutral: adminStats.neutralCount,
        negative: adminStats.negativeCount,
        positivePercent: adminStats.positivePercent,
        neutralPercent: adminStats.neutralPercent,
        negativePercent: adminStats.negativePercent,
      },
      topRatedServices,
      attentionServices,
    };
  } catch (error) {
    console.error('Database error in getAnalyticsSummary:', error);
    throw new Error('Unable to generate analytics summary.', { cause: error });
  }
}

export async function getAnalyticsRatings(): Promise<RatingsDistributionItem[]> {
  try {
    const rows = await db
      .select({
        rating: feedback.rating,
        count: count(),
      })
      .from(feedback)
      .groupBy(feedback.rating)
      .orderBy(asc(feedback.rating));

    const map = new Map<number, number>();
    for (const r of rows) {
      map.set(r.rating, Number(r.count));
    }

    return [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: map.get(rating) ?? 0,
    }));
  } catch (error) {
    console.error('Database error in getAnalyticsRatings:', error);
    throw new Error('Unable to load ratings distribution.', { cause: error });
  }
}

export async function getAnalyticsCategories(): Promise<CategoryDistributionItem[]> {
  try {
    const rows = await db
      .select({
        category: feedback.category,
        count: count(),
        avgRating: sql<string>`COALESCE(AVG(${feedback.rating}), 0)`,
      })
      .from(feedback)
      .groupBy(feedback.category)
      .orderBy(desc(count()));

    return rows.map((r) => ({
      category: r.category,
      count: Number(r.count),
      avgRating: Number(Number(r.avgRating).toFixed(2)),
    }));
  } catch (error) {
    console.error('Database error in getAnalyticsCategories:', error);
    throw new Error('Unable to load category distribution.', { cause: error });
  }
}

export async function getAnalyticsTrends(): Promise<TrendPoint[]> {
  try {
    const rows = await db
      .select({
        period: sql<string>`TO_CHAR(DATE_TRUNC('month', ${feedback.createdAt}), 'YYYY-MM')`,
        count: count(),
        avgRating: sql<string>`COALESCE(AVG(${feedback.rating}), 0)`,
      })
      .from(feedback)
      .groupBy(sql`DATE_TRUNC('month', ${feedback.createdAt})`)
      .orderBy(sql`DATE_TRUNC('month', ${feedback.createdAt}) ASC`);

    return rows.map((r) => ({
      period: r.period,
      count: Number(r.count),
      avgRating: Number(Number(r.avgRating).toFixed(2)),
    }));
  } catch (error) {
    console.error('Database error in getAnalyticsTrends:', error);
    throw new Error('Unable to load submission trends.', { cause: error });
  }
}
