export const FEEDBACK_CATEGORIES = [
  'Product',
  'Service',
  'Education',
  'Event',
  'Customer Support',
  'Platform',
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export type SentimentLabel = 'Positive' | 'Neutral' | 'Negative';
export type UserRole = 'user' | 'admin';

export function classifySentiment(rating: number): SentimentLabel {
  if (rating >= 4) return 'Positive';
  if (rating === 3) return 'Neutral';
  return 'Negative';
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface FeedbackItem {
  id: number;
  userId: number;
  userName?: string;
  userEmail?: string;
  category: string;
  serviceName: string;
  rating: number;
  title: string;
  comments: string;
  suggestions: string;
  sentiment: SentimentLabel;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedFeedbackResponse {
  items: FeedbackItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UserDashboardData {
  totalSubmitted: number;
  averageRating: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  topCategory: string | null;
  recentFeedback: FeedbackItem[];
  allFeedback: FeedbackItem[];
}

export interface AdminDashboardData {
  totalUsers: number;
  totalFeedback: number;
  averageRating: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePercent: number;
  neutralPercent: number;
  negativePercent: number;
  recentFeedback: FeedbackItem[];
  categorySummary: Array<{
    category: string;
    count: number;
    avgRating: number;
  }>;
}

export interface PublicStatsData {
  totalFeedback: number;
  totalUsers: number;
  averageRating: number;
  positivePercent: number;
  categoriesCovered: number;
  recentHighlights: Array<{
    id: number;
    category: string;
    serviceName: string;
    rating: number;
    title: string;
    comments: string;
    sentiment: SentimentLabel;
    authorName: string;
    createdAt: string;
  }>;
}

export interface AnalyticsSummaryData {
  totalFeedback: number;
  totalUsers: number;
  averageRating: number;
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
    positivePercent: number;
    neutralPercent: number;
    negativePercent: number;
  };
  topRatedServices: Array<{
    serviceName: string;
    category: string;
    avgRating: number;
    count: number;
  }>;
  attentionServices: Array<{
    serviceName: string;
    category: string;
    avgRating: number;
    count: number;
  }>;
}

export interface RatingsDistributionItem {
  rating: number;
  count: number;
}

export interface CategoryDistributionItem {
  category: string;
  count: number;
  avgRating: number;
}

export interface TrendPoint {
  period: string;
  count: number;
  avgRating: number;
}
