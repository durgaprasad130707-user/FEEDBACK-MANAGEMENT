import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest, downloadCsvReport } from '../lib/api.ts';
import { AdminLayout } from '../components/AdminLayout.tsx';
import { StarRatingDisplay } from '../components/StarRating.tsx';
import { SentimentIndicator } from '../components/SentimentLabel.tsx';
import {
  FEEDBACK_CATEGORIES,
  type AdminDashboardData,
  type FeedbackItem,
  type PaginatedFeedbackResponse,
} from '../types/feedback.ts';
import type { AppRoute } from '../components/Navbar.tsx';

interface AdminDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function AdminDashboardPage({
  onNavigate,
  onNotify,
}: AdminDashboardPageProps) {
  const { user, getToken } = useAuth();
  const [stats, setStats] = useState<AdminDashboardData | null>(null);
  const [tableData, setTableData] = useState<PaginatedFeedbackResponse | null>(
    null
  );
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingTable, setLoadingTable] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [rating, setRating] = useState('all');
  const [sentiment, setSentiment] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>(
    'newest'
  );
  const [page, setPage] = useState(1);

  // Modals
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(
    null
  );
  const [deletingItem, setDeletingItem] = useState<FeedbackItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const buildFilterQuery = useCallback(
    (includePagination: boolean) => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'all') params.set('category', category);
      if (rating !== 'all') params.set('rating', rating);
      if (sentiment !== 'all') params.set('sentiment', sentiment);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      params.set('sortBy', sortBy);
      if (includePagination) {
        params.set('page', String(page));
        params.set('limit', '8');
      }
      return params.toString();
    },
    [search, category, rating, sentiment, dateFrom, dateTo, sortBy, page]
  );

  const loadStats = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoadingStats(true);
    try {
      const token = await getToken();
      const res = await apiRequest<AdminDashboardData>('/api/dashboard/admin', {
        token,
      });
      setStats(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load administrator statistics.'
      );
    } finally {
      setLoadingStats(false);
    }
  }, [user, getToken]);

  const loadTable = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoadingTable(true);
    try {
      const token = await getToken();
      const qs = buildFilterQuery(true);
      const res = await apiRequest<PaginatedFeedbackResponse>(
        `/api/feedback?${qs}`,
        { token }
      );
      setTableData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load feedback records.'
      );
    } finally {
      setLoadingTable(false);
    }
  }, [user, getToken, buildFilterQuery]);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      onNavigate('/admin-login');
      return;
    }
    loadStats();
  }, [user, onNavigate, loadStats]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    loadTable();
  }, [user, loadTable]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('all');
    setRating('all');
    setSentiment('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
    setPage(1);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      const token = await getToken();
      await apiRequest(`/api/feedback/${deletingItem.id}`, {
        method: 'DELETE',
        token,
      });
      setDeletingItem(null);
      if (selectedFeedback?.id === deletingItem.id) {
        setSelectedFeedback(null);
      }
      onNotify('success', 'Feedback record deleted from database.');
      await Promise.all([loadStats(), loadTable()]);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to delete feedback record.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication required.');
      await downloadCsvReport(buildFilterQuery(false), token);
      onNotify('success', 'CSV feedback report downloaded.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to export CSV report.'
      );
    } finally {
      setExportingCsv(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return null;
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return (
    <AdminLayout
      currentRoute="/admin"
      breadcrumb="Feedback Dashboard"
      onNavigate={onNavigate}
      onExportCsv={handleExportCsv}
      exportingCsv={exportingCsv}
    >
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1E3B]">
              Administrator Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor live feedback metrics, filter incoming submissions, and
              generate management summaries.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-[#0B1E3B] hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Generate Report</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* 6 Required Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Users</p>
            <p className="mt-2 text-2xl font-bold font-mono text-[#0B1E3B] tabular-nums">
              {loadingStats ? '—' : (stats?.totalUsers ?? 0).toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Feedback</p>
            <p className="mt-2 text-2xl font-bold font-mono text-[#0B1E3B] tabular-nums">
              {loadingStats
                ? '—'
                : (stats?.totalFeedback ?? 0).toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Average Rating</p>
            <p className="mt-2 text-2xl font-bold font-mono text-blue-700 tabular-nums">
              {loadingStats
                ? '—'
                : `${(stats?.averageRating ?? 0).toFixed(2)}`}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">out of 5.00</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Positive Feedback
            </p>
            <p className="mt-2 text-2xl font-bold font-mono text-teal-700 tabular-nums">
              {loadingStats ? '—' : stats?.positiveCount ?? 0}
            </p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              {stats?.positivePercent ?? 0}% share
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Neutral Feedback
            </p>
            <p className="mt-2 text-2xl font-bold font-mono text-amber-700 tabular-nums">
              {loadingStats ? '—' : stats?.neutralCount ?? 0}
            </p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              {stats?.neutralPercent ?? 0}% share
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Negative Feedback
            </p>
            <p className="mt-2 text-2xl font-bold font-mono text-red-700 tabular-nums">
              {loadingStats ? '—' : stats?.negativeCount ?? 0}
            </p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
              {stats?.negativePercent ?? 0}% share
            </p>
          </div>
        </div>

        {/* Feedback Management Table */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#0B1E3B]">
                  Feedback Management Table
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Search by contributor name or keyword, filter by category,
                  star rating, sentiment, or submission date.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1E3B] cursor-pointer self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search username, title, service..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">All Categories</option>
                {FEEDBACK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={rating}
                onChange={(e) => {
                  setRating(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by rating"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>

              <select
                value={sentiment}
                onChange={(e) => {
                  setSentiment(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by sentiment"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">All Sentiments</option>
                <option value="Positive">Positive</option>
                <option value="Neutral">Neutral</option>
                <option value="Negative">Negative</option>
              </select>

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter from date"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              />

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(
                    e.target.value as 'newest' | 'oldest' | 'highest' | 'lowest'
                  );
                  setPage(1);
                }}
                aria-label="Sort feedback"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest">Highest Rating</option>
                <option value="lowest">Lowest Rating</option>
              </select>
            </div>

            {dateFrom && (
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span>To date (optional):</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter to date"
                  className="px-2.5 py-1 text-xs rounded-md border border-slate-300 bg-white"
                />
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Contributor</th>
                  <th className="py-3 px-4">Category & Service</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Sentiment</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loadingTable ? (
                  [1, 2, 3, 4, 5].map((n) => (
                    <tr key={n}>
                      <td colSpan={8} className="py-3.5 px-4">
                        <div className="h-5 bg-slate-100 rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : tableData && tableData.items.length > 0 ? (
                  tableData.items.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        #{item.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-900">
                          {item.userName || 'Unknown'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.userEmail || ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800 whitespace-nowrap">
                          {item.category}
                        </p>
                        <p className="text-xs text-slate-500 max-w-[200px] truncate">
                          {item.serviceName}
                        </p>
                      </td>
                      <td className="py-3 px-4 max-w-[260px]">
                        <p className="font-medium text-[#0B1E3B] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {item.comments}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StarRatingDisplay rating={item.rating} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <SentimentIndicator sentiment={item.sentiment} />
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedFeedback(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="View detailed feedback"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-red-200 bg-white text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Delete feedback"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 px-4 text-center text-sm text-slate-500"
                    >
                      No feedback records match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {tableData && (
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <p className="font-mono tabular-nums">
                Showing page {tableData.pagination.page} of{' '}
                {tableData.pagination.totalPages} ({tableData.pagination.total}{' '}
                total records)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={page >= tableData.pagination.totalPages}
                  onClick={() =>
                    setPage((p) =>
                      Math.min(tableData.pagination.totalPages, p + 1)
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Recent Feedback & Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B1E3B] mb-4">
              Recent Feedback Activity
            </h2>
            <div className="divide-y divide-slate-100">
              {(stats?.recentFeedback ?? []).map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {item.userName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#0B1E3B] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                      {item.comments}
                    </p>
                  </div>
                  <div className="shrink-0 text-right space-y-1">
                    <StarRatingDisplay rating={item.rating} />
                    <div>
                      <SentimentIndicator sentiment={item.sentiment} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B1E3B] mb-4">
              Category Summary
            </h2>
            <div className="space-y-4">
              {(stats?.categorySummary ?? []).map((cat) => {
                const widthPct =
                  stats && stats.totalFeedback > 0
                    ? Math.round((cat.count / stats.totalFeedback) * 100)
                    : 0;
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">
                        {cat.category}
                      </span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {cat.count} entries · {cat.avgRating.toFixed(2)}★
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${Math.max(4, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* View Detailed Feedback Modal */}
      {selectedFeedback && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  Feedback Record #FB-
                  {String(selectedFeedback.id).padStart(4, '0')}
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#0B1E3B]">
                  {selectedFeedback.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFeedback(null)}
                aria-label="Close detail dialog"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div>
                <p className="text-slate-500">Submitted By</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {selectedFeedback.userName}
                </p>
                <p className="text-slate-500">{selectedFeedback.userEmail}</p>
              </div>
              <div>
                <p className="text-slate-500">Category & Service</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {selectedFeedback.category}
                </p>
                <p className="text-slate-600">{selectedFeedback.serviceName}</p>
              </div>
              <div>
                <p className="text-slate-500 mb-1">Rating</p>
                <StarRatingDisplay rating={selectedFeedback.rating} />
              </div>
              <div>
                <p className="text-slate-500 mb-1">Sentiment</p>
                <SentimentIndicator sentiment={selectedFeedback.sentiment} />
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-slate-500">Comments</p>
                <p className="mt-1 text-slate-800 leading-relaxed">
                  {selectedFeedback.comments}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Suggestions
                </p>
                <p className="mt-1 text-slate-800 leading-relaxed">
                  {selectedFeedback.suggestions || 'No suggestions provided.'}
                </p>
              </div>

              <p className="text-xs font-mono text-slate-500 pt-2 border-t border-slate-100">
                Submitted: {formatDate(selectedFeedback.createdAt)} · Last
                Updated: {formatDate(selectedFeedback.updatedAt)}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setDeletingItem(selectedFeedback)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Entry</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFeedback(null)}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1E3B]">
              Delete Feedback Record?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Permanently remove{' '}
              <span className="font-semibold text-slate-900">
                “{deletingItem.title}”
              </span>{' '}
              submitted by {deletingItem.userName}? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Executive Feedback Summary Report Modal */}
      {showReportModal && stats && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-medium text-teal-700">
                  Executive Feedback Summary
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#0B1E3B]">
                  Feedback Management System Report
                </h2>
                <p className="text-xs font-mono text-slate-500 mt-1">
                  Generated {new Date().toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 no-print cursor-pointer"
                aria-label="Close report"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Total Feedback</p>
                <p className="mt-1 text-xl font-bold font-mono text-[#0B1E3B] tabular-nums">
                  {stats.totalFeedback}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Average Rating</p>
                <p className="mt-1 text-xl font-bold font-mono text-blue-700 tabular-nums">
                  {stats.averageRating.toFixed(2)} / 5
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Registered Users</p>
                <p className="mt-1 text-xl font-bold font-mono text-[#0B1E3B] tabular-nums">
                  {stats.totalUsers}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0B1E3B] mb-2">
                Sentiment Summary
              </h3>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-teal-700 font-semibold">Positive:</span>{' '}
                  {stats.positiveCount} ({stats.positivePercent}%)
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-amber-700 font-semibold">Neutral:</span>{' '}
                  {stats.neutralCount} ({stats.neutralPercent}%)
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-red-700 font-semibold">Negative:</span>{' '}
                  {stats.negativeCount} ({stats.negativePercent}%)
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0B1E3B] mb-2">
                Category Performance
              </h3>
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="py-2 px-3 text-left">Category</th>
                    <th className="py-2 px-3 text-right">Submissions</th>
                    <th className="py-2 px-3 text-right">Avg Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {stats.categorySummary.map((cat) => (
                    <tr key={cat.category}>
                      <td className="py-2 px-3 font-medium text-slate-800">
                        {cat.category}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {cat.count}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {cat.avgRating.toFixed(2)} / 5
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 no-print">
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Download CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Report</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
