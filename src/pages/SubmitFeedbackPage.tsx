import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { StarRatingInput, StarRatingDisplay } from '../components/StarRating.tsx';
import { SentimentIndicator } from '../components/SentimentLabel.tsx';
import {
  FEEDBACK_CATEGORIES,
  classifySentiment,
  type FeedbackItem,
} from '../types/feedback.ts';
import type { AppRoute } from '../components/Navbar.tsx';

interface SubmitFeedbackPageProps {
  onNavigate: (route: AppRoute) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function SubmitFeedbackPage({
  onNavigate,
  onNotify,
}: SubmitFeedbackPageProps) {
  const { user, getToken } = useAuth();
  const [category, setCategory] = useState<string>(FEEDBACK_CATEGORIES[0]);
  const [serviceName, setServiceName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [comments, setComments] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<FeedbackItem | null>(
    null
  );

  const previewSentiment = classifySentiment(rating);

  const handleReset = () => {
    setCategory(FEEDBACK_CATEGORIES[0]);
    setServiceName('');
    setRating(5);
    setTitle('');
    setComments('');
    setSuggestions('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (serviceName.trim().length < 2) {
      setError('Please enter the product, service, course, or event name.');
      return;
    }
    if (title.trim().length < 3) {
      setError('Feedback title must be at least 3 characters.');
      return;
    }
    if (comments.trim().length < 10) {
      setError('Please write at least 10 characters in your comments.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const res = await apiRequest<{ feedback: FeedbackItem }>('/api/feedback', {
        method: 'POST',
        token,
        body: {
          category,
          serviceName: serviceName.trim(),
          rating,
          title: title.trim(),
          comments: comments.trim(),
          suggestions: suggestions.trim(),
        },
      });
      setSubmittedRecord(res.feedback);
      onNotify('success', 'Thank you! Your feedback has been recorded.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to submit feedback.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-16 px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#0B1E3B]">
            Sign in to submit feedback
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Creating a free account links your ratings and comments to your
            personal dashboard so you can review, edit, or delete your entries
            later.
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

  if (submittedRecord) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-14 px-6">
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 lg:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-2xl font-bold text-[#0B1E3B]">
                Feedback Submitted Successfully
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Reference ID{' '}
                <span className="font-mono font-semibold text-slate-800">
                  #FB-{String(submittedRecord.id).padStart(4, '0')}
                </span>{' '}
                has been saved to your feedback history.
              </p>
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-5 space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-slate-600 flex items-center gap-2">
                <span className="font-medium text-slate-900">
                  {submittedRecord.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{submittedRecord.serviceName}</span>
              </div>
              <SentimentIndicator sentiment={submittedRecord.sentiment} />
            </div>
            <StarRatingDisplay rating={submittedRecord.rating} />
            <p className="font-semibold text-[#0B1E3B] text-base">
              {submittedRecord.title}
            </p>
            <p className="text-slate-600 leading-relaxed">
              {submittedRecord.comments}
            </p>
            {submittedRecord.suggestions && (
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-500">
                  Suggestions for improvement
                </p>
                <p className="mt-1 text-slate-700">
                  {submittedRecord.suggestions}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              View in My Dashboard
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedRecord(null);
                handleReset();
              }}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Submit Another Entry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-12 px-6">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-[#0B1E3B]">
            Submit Feedback
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Share your rating, observations, and suggestions. Sentiment is
            classified automatically based on your star rating.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="fb-user"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Submitted By
                </label>
                <input
                  id="fb-user"
                  type="text"
                  readOnly
                  value={`${user.name} (${user.email})`}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-600"
                />
              </div>

              <div>
                <label
                  htmlFor="fb-category"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Feedback Category
                </label>
                <select
                  id="fb-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {FEEDBACK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="fb-service"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Service, Product, Course, or Event Name
              </label>
              <input
                id="fb-service"
                type="text"
                required
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="e.g., Campus Library Portal, Annual Tech Symposium, Mobile App"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="fb-rating"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Overall Rating (1–5 Stars)
                </label>
                <StarRatingInput
                  id="fb-rating"
                  value={rating}
                  onChange={setRating}
                />
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-slate-500 mb-1">
                  Detected Sentiment
                </p>
                <SentimentIndicator sentiment={previewSentiment} />
              </div>
            </div>

            <div>
              <label
                htmlFor="fb-title"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Feedback Title
              </label>
              <input
                id="fb-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your experience in one clear sentence"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="fb-comments"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Detailed Comments
              </label>
              <textarea
                id="fb-comments"
                required
                rows={4}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Describe what worked well or what issues you encountered..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 resize-y"
              />
            </div>

            <div>
              <label
                htmlFor="fb-suggestions"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Suggestions for Improvement{' '}
                <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <textarea
                id="fb-suggestions"
                rows={3}
                value={suggestions}
                onChange={(e) => setSuggestions(e.target.value)}
                placeholder="Share any actionable changes you would like to see..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 resize-y"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleReset}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Submit Feedback'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
