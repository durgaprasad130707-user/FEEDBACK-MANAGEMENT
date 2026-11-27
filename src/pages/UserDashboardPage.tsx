import React, { useCallback, useEffect, useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  StarRatingDisplay,
  StarRatingInput,
} from '../components/StarRating.tsx';
import { SentimentIndicator } from '../components/SentimentLabel.tsx';
import {
  FEEDBACK_CATEGORIES,
  classifySentiment,
  type FeedbackItem,
  type UserDashboardData,
} from '../types/feedback.ts';
import type { AppRoute } from '../components/Navbar.tsx';

interface UserDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function UserDashboardPage({
  onNavigate,
  onNotify,
}: UserDashboardPageProps) {
  const { user, getToken } = useAuth();
  const [data, setData] = useState<UserDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Edit modal state
  const [editingItem, setEditingItem] = useState<FeedbackItem | null>(null);
  const [editCategory, setEditCategory] = useState<string>(FEEDBACK_CATEGORIES[0]);
  const [editServiceName, setEditServiceName] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [editTitle, setEditTitle] = useState('');
  const [editComments, setEditComments] = useState('');
  const [editSuggestions, setEditSuggestions] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation state
  const [deletingItem, setDeletingItem] = useState<FeedbackItem | null>(null);
  const [deletingInProgress, setDeletingInProgress] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await apiRequest<UserDashboardData>('/api/dashboard/user', {
        token,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [user, getToken]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const openEditModal = (item: FeedbackItem) => {
    setEditingItem(item);
    setEditCategory(item.category);
    setEditServiceName(item.serviceName);
    setEditRating(item.rating);
    setEditTitle(item.title);
    setEditComments(item.comments);
    setEditSuggestions(item.suggestions);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const token = await getToken();
      await apiRequest(`/api/feedback/${editingItem.id}`, {
        method: 'PUT',
        token,
        body: {
          category: editCategory,
          serviceName: editServiceName.trim(),
          rating: editRating,
          title: editTitle.trim(),
          comments: editComments.trim(),
          suggestions: editSuggestions.trim(),
        },
      });
      setEditingItem(null);
      onNotify('success', 'Feedback updated successfully.');
      await loadDashboard();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save feedback changes.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeletingInProgress(true);
    try {
      const token = await getToken();
      await apiRequest(`/api/feedback/${deletingItem.id}`, {
        method: 'DELETE',
        token,
      });
      setDeletingItem(null);
      onNotify('success', 'Feedback entry deleted.');
      await loadDashboard();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to delete feedback.'
      );
    } finally {
      setDeletingInProgress(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-16 px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#0B1E3B]">
            Sign in to view your dashboard
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your dashboard displays every rating, comment, and suggestion you
            have submitted, along with edit and delete controls.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredFeedback = (data?.allFeedback ?? []).filter((item) => {
    const matchesCategory =
      categoryFilter === 'all' || item.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.serviceName.toLowerCase().includes(q) ||
      item.comments.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-teal-700">User Dashboard</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B1E3B]">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review your personal feedback statistics, recent submissions, and
              complete feedback history.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-[#0B1E3B] hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                Open Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/submit')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Submit New Feedback</span>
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

        {/* Personal KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Total Feedback Submitted
            </p>
            <p className="mt-2 text-3xl font-bold font-mono text-[#0B1E3B] tabular-nums">
              {loading ? '—' : data?.totalSubmitted ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Recorded under your account
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Average Rating Given
            </p>
            <p className="mt-2 text-3xl font-bold font-mono text-[#0B1E3B] tabular-nums">
              {loading
                ? '—'
                : data && data.totalSubmitted > 0
                  ? `${data.averageRating.toFixed(2)} / 5`
                  : '0.00 / 5'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Mean across all submissions
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Sentiment Breakdown
            </p>
            <div className="mt-2 flex items-baseline gap-3 font-mono tabular-nums text-sm">
              <span className="text-teal-700 font-semibold">
                {data?.positiveCount ?? 0} Pos
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-amber-700 font-semibold">
                {data?.neutralCount ?? 0} Neu
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-red-700 font-semibold">
                {data?.negativeCount ?? 0} Neg
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Automatic star classification
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Most Reviewed Category
            </p>
            <p className="mt-2 text-xl font-bold text-[#0B1E3B] truncate">
              {loading ? '—' : data?.topCategory ?? 'None yet'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Primary area of feedback
            </p>
          </div>
        </div>

        {/* Feedback History Section */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#0B1E3B]">
                Your Feedback History
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Edit or remove any entry you previously submitted.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search your feedback..."
                  className="w-full sm:w-60 pl-9 pr-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                <option value="all">All Categories</option>
                {FEEDBACK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-14 rounded-lg bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : filteredFeedback.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#0B1E3B]">
                {data && data.totalSubmitted > 0
                  ? 'No feedback matches your search filter'
                  : 'You have not submitted any feedback yet'}
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {data && data.totalSubmitted > 0
                  ? 'Try clearing your search term or switching to All Categories.'
                  : 'Submit your first rating and suggestion to start building your personal feedback log.'}
              </p>
              {data && data.totalSubmitted === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('/submit')}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Submit First Feedback</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredFeedback.map((item) => (
                <div
                  key={item.id}
                  className="p-6 hover:bg-slate-50/70 transition-colors flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-500">
                        #FB-{String(item.id).padStart(4, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-700">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.serviceName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <h3 className="text-base font-semibold text-[#0B1E3B]">
                        {item.title}
                      </h3>
                      <StarRatingDisplay rating={item.rating} />
                      <SentimentIndicator sentiment={item.sentiment} />
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.comments}
                    </p>

                    {item.suggestions && (
                      <p className="text-xs text-slate-600 pt-1">
                        <span className="font-semibold text-slate-700">
                          Suggestion:{' '}
                        </span>
                        {item.suggestions}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Edit Feedback Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2
                id="edit-modal-title"
                className="text-lg font-bold text-[#0B1E3B]"
              >
                Edit Feedback #FB-{String(editingItem.id).padStart(4, '0')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  >
                    {FEEDBACK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service / Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editServiceName}
                    onChange={(e) => setEditServiceName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <StarRatingInput value={editRating} onChange={setEditRating} />
                <SentimentIndicator sentiment={classifySentiment(editRating)} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Comments
                </label>
                <textarea
                  rows={3}
                  required
                  value={editComments}
                  onChange={(e) => setEditComments(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Suggestions
                </label>
                <textarea
                  rows={2}
                  value={editSuggestions}
                  onChange={(e) => setEditSuggestions(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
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
              Delete Feedback Entry?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              This will permanently delete{' '}
              <span className="font-semibold text-slate-900">
                “{deletingItem.title}”
              </span>
              . This action cannot be undone.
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
                disabled={deletingInProgress}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deletingInProgress ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
