import React, { useCallback, useEffect, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line, Pie } from 'react-chartjs-2';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest, downloadCsvReport } from '../lib/api.ts';
import { AdminLayout } from '../components/AdminLayout.tsx';
import { StarRatingDisplay } from '../components/StarRating.tsx';
import type { AppRoute } from '../components/Navbar.tsx';
import type {
  AnalyticsSummaryData,
  CategoryDistributionItem,
  RatingsDistributionItem,
  TrendPoint,
} from '../types/feedback.ts';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface AnalyticsDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const CATEGORY_COLORS = [
  '#0B1E3B',
  '#1D4ED8',
  '#0D9488',
  '#2563EB',
  '#0F766E',
  '#475569',
];

export function AnalyticsDashboardPage({
  onNavigate,
  onNotify,
}: AnalyticsDashboardPageProps) {
  const { user, getToken } = useAuth();
  const [summary, setSummary] = useState<AnalyticsSummaryData | null>(null);
  const [ratings, setRatings] = useState<RatingsDistributionItem[]>([]);
  const [categories, setCategories] = useState<CategoryDistributionItem[]>([]);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const [summaryRes, ratingsRes, categoriesRes, trendsRes] =
        await Promise.all([
          apiRequest<AnalyticsSummaryData>('/api/analytics/summary', { token }),
          apiRequest<{ ratings: RatingsDistributionItem[] }>(
            '/api/analytics/ratings',
            { token }
          ),
          apiRequest<{ categories: CategoryDistributionItem[] }>(
            '/api/analytics/categories',
            { token }
          ),
          apiRequest<{ trends: TrendPoint[] }>('/api/analytics/trends', {
            token,
          }),
        ]);

      setSummary(summaryRes);
      setRatings(ratingsRes.ratings);
      setCategories(categoriesRes.categories);
      setTrends(trendsRes.trends);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load analytics dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [user, getToken]);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      onNavigate('/admin-login');
      return;
    }
    loadAnalytics();
  }, [user, onNavigate, loadAnalytics]);

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication required.');
      await downloadCsvReport('', token);
      onNotify('success', 'Full feedback report downloaded as CSV.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to export CSV.'
      );
    } finally {
      setExportingCsv(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return null;
  }

  // 1. Pie Chart: Category Distribution
  const categoryPieData = {
    labels: categories.map((c) => c.category),
    datasets: [
      {
        label: 'Submissions',
        data: categories.map((c) => c.count),
        backgroundColor: categories.map(
          (_, idx) => CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
        ),
        borderColor: '#FFFFFF',
        borderWidth: 2,
      },
    ],
  };

  // 2. Bar Chart: Ratings Distribution (1-5 stars)
  const ratingsBarData = {
    labels: ratings.map((r) => `${r.rating} ${r.rating === 1 ? 'Star' : 'Stars'}`),
    datasets: [
      {
        label: 'Feedback Count',
        data: ratings.map((r) => r.count),
        backgroundColor: [
          '#DC2626',
          '#EA580C',
          '#D97706',
          '#1D4ED8',
          '#0D9488',
        ],
        borderRadius: 6,
        maxBarThickness: 48,
      },
    ],
  };

  // 3. Doughnut Chart: Sentiment Distribution
  const sentimentDoughnutData = {
    labels: ['Positive (4–5★)', 'Neutral (3★)', 'Negative (1–2★)'],
    datasets: [
      {
        label: 'Submissions',
        data: summary
          ? [
              summary.sentiment.positive,
              summary.sentiment.neutral,
              summary.sentiment.negative,
            ]
          : [0, 0, 0],
        backgroundColor: ['#0D9488', '#D97706', '#DC2626'],
        borderColor: '#FFFFFF',
        borderWidth: 2,
      },
    ],
  };

  // 4. Line Chart: Submissions Over Time
  const trendsLineData = {
    labels: trends.map((t) => t.period),
    datasets: [
      {
        label: 'Feedback Submissions',
        data: trends.map((t) => t.count),
        borderColor: '#1D4ED8',
        backgroundColor: 'rgba(29, 78, 216, 0.12)',
        pointBackgroundColor: '#0B1E3B',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
        fill: true,
        tension: 0.3,
      },
    ],
  };

  return (
    <AdminLayout
      currentRoute="/analytics"
      breadcrumb="Analytics & Charts"
      onNavigate={onNavigate}
      onExportCsv={handleExportCsv}
      exportingCsv={exportingCsv}
    >
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1E3B]">
            Feedback Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive Chart.js visualizations computed directly from stored
            database records.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Headline KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Total Feedback Analyzed
            </p>
            <p className="mt-2 text-2xl font-bold font-mono text-[#0B1E3B] tabular-nums">
              {loading ? '—' : summary?.totalFeedback ?? 0}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Mean Rating</p>
            <p className="mt-2 text-2xl font-bold font-mono text-blue-700 tabular-nums">
              {loading
                ? '—'
                : `${(summary?.averageRating ?? 0).toFixed(2)} / 5`}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Positive Share</p>
            <p className="mt-2 text-2xl font-bold font-mono text-teal-700 tabular-nums">
              {loading
                ? '—'
                : `${(summary?.sentiment.positivePercent ?? 0).toFixed(1)}%`}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Active Categories
            </p>
            <p className="mt-2 text-2xl font-bold font-mono text-[#0B1E3B] tabular-nums">
              {loading ? '—' : categories.length}
            </p>
          </div>
        </div>

        {/* 4 Interactive Chart.js Visualizations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Pie Chart - Category Distribution */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-[#0B1E3B]">
                1. Feedback Distribution by Category
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Share of total submissions across active feedback categories.
              </p>
            </div>
            <div className="h-72 flex items-center justify-center">
              {loading ? (
                <div className="w-56 h-56 rounded-full bg-slate-100 animate-pulse" />
              ) : categories.length > 0 ? (
                <Pie
                  data={categoryPieData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'right',
                        labels: {
                          usePointStyle: true,
                          padding: 16,
                          font: { family: 'DM Sans', size: 12 },
                        },
                      },
                    },
                  }}
                />
              ) : (
                <p className="text-sm text-slate-500">No category data yet.</p>
              )}
            </div>
          </section>

          {/* Chart 2: Bar Chart - Ratings Distribution (1-5 stars) */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-[#0B1E3B]">
                2. Star Ratings Distribution (1–5 Stars)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Frequency count for each star rating level.
              </p>
            </div>
            <div className="h-72">
              {loading ? (
                <div className="w-full h-full rounded-lg bg-slate-100 animate-pulse" />
              ) : (
                <Bar
                  data={ratingsBarData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: { precision: 0 },
                        grid: { color: '#F1F5F9' },
                      },
                      x: {
                        grid: { display: false },
                      },
                    },
                  }}
                />
              )}
            </div>
          </section>

          {/* Chart 3: Doughnut Chart - Sentiment Breakdown */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-[#0B1E3B]">
                3. Sentiment Classification Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Positive (4–5 stars), Neutral (3 stars), and Negative (1–2
                stars).
              </p>
            </div>
            <div className="h-72 flex items-center justify-center">
              {loading ? (
                <div className="w-56 h-56 rounded-full bg-slate-100 animate-pulse" />
              ) : (
                <Doughnut
                  data={sentimentDoughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '62%',
                    plugins: {
                      legend: {
                        position: 'right',
                        labels: {
                          usePointStyle: true,
                          padding: 16,
                          font: { family: 'DM Sans', size: 12 },
                        },
                      },
                    },
                  }}
                />
              )}
            </div>
          </section>

          {/* Chart 4: Line Chart - Submissions Over Time */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-[#0B1E3B]">
                4. Feedback Submissions Over Time
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Monthly submission volume tracked chronologically.
              </p>
            </div>
            <div className="h-72">
              {loading ? (
                <div className="w-full h-full rounded-lg bg-slate-100 animate-pulse" />
              ) : trends.length > 0 ? (
                <Line
                  data={trendsLineData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: { precision: 0 },
                        grid: { color: '#F1F5F9' },
                      },
                      x: {
                        grid: { display: false },
                      },
                    },
                  }}
                />
              ) : (
                <p className="text-sm text-slate-500 flex items-center justify-center h-full">
                  No timeline records yet.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Service Performance Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B1E3B] mb-4">
              Highest-Rated Products & Services
            </h2>
            {summary && summary.topRatedServices.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {summary.topRatedServices.map((svc) => (
                  <div
                    key={`${svc.category}-${svc.serviceName}`}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {svc.serviceName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {svc.category} · {svc.count}{' '}
                        {svc.count === 1 ? 'review' : 'reviews'}
                      </p>
                    </div>
                    <StarRatingDisplay rating={svc.avgRating} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No service data yet.</p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B1E3B] mb-4">
              Services Requiring Attention (≤ 3.5 Stars)
            </h2>
            {summary && summary.attentionServices.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {summary.attentionServices.map((svc) => (
                  <div
                    key={`${svc.category}-${svc.serviceName}`}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {svc.serviceName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {svc.category} · {svc.count}{' '}
                        {svc.count === 1 ? 'review' : 'reviews'}
                      </p>
                    </div>
                    <StarRatingDisplay rating={svc.avgRating} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                All services currently maintain ratings above 3.5 stars.
              </p>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
