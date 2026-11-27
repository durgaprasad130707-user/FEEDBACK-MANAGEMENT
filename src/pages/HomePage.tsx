import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { StarRatingDisplay } from '../components/StarRating.tsx';
import { SentimentIndicator } from '../components/SentimentLabel.tsx';
import type { AppRoute } from '../components/Navbar.tsx';
import type { PublicStatsData } from '../types/feedback.ts';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_feedback_workspace_1795786894509.jpg';

export function HomePage({ onNavigate }: HomePageProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<PublicStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<PublicStatsData>('/api/dashboard/public')
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        console.error('Failed to load overview stats:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return (
    <div className="bg-slate-50">
      {/* Hero Split Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-teal-700">
                Structured feedback collection and analytics
              </p>
              <h1
                className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0B1E3B] leading-[1.12]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Turn everyday user feedback into clear service decisions
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Collect five-star ratings, written comments, and improvement
                suggestions across products, courses, events, and campus
                services. Every response is classified by sentiment and surfaced
                in live dashboards.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/submit')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Submit Feedback</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      user
                        ? user.role === 'admin'
                          ? '/admin'
                          : '/dashboard'
                        : '/register'
                    )
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg border border-slate-300 text-[#0B1E3B] bg-white hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {user
                      ? user.role === 'admin'
                        ? 'Open Admin Console'
                        : 'Open My Dashboard'
                      : 'Create Free Account'}
                  </span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="w-full h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-[#0B1E3B] relative">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Modern executive studio workspace for reviewing customer and academic service feedback"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B1E3B] via-[#133261] to-[#0D9488]/60 flex flex-col items-center justify-center p-8 text-center text-white">
                    <BarChart3 className="w-12 h-12 text-teal-300 mb-3" />
                    <p className="text-lg font-semibold">
                      Feedback Management System
                    </p>
                    <p className="text-sm text-slate-200 mt-1 max-w-sm">
                      Centralized ratings, structured comments, and sentiment
                      analytics
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Live Statistics Strip below hero split */}
          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Feedback Collected
              </p>
              <p className="mt-2 text-3xl font-bold font-mono text-[#0B1E3B] tabular-nums">
                {loading ? '—' : (stats?.totalFeedback ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Verified submissions stored
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Average Satisfaction Rating
              </p>
              <p className="mt-2 text-3xl font-bold font-mono text-[#0B1E3B] tabular-nums">
                {loading
                  ? '—'
                  : `${(stats?.averageRating ?? 0).toFixed(2)} / 5`}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across all active categories
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Positive Sentiment Share
              </p>
              <p className="mt-2 text-3xl font-bold font-mono text-teal-700 tabular-nums">
                {loading
                  ? '—'
                  : `${(stats?.positivePercent ?? 0).toFixed(1)}%`}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Ratings of 4 and 5 stars
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Registered Contributors
              </p>
              <p className="mt-2 text-3xl font-bold font-mono text-[#0B1E3B] tabular-nums">
                {loading ? '—' : (stats?.totalUsers ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {stats?.categoriesCovered ?? 6} feedback categories
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities / Asymmetric Feature Bento */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1E3B]">
            Built for transparent collection and measurable follow-through
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Every workflow connects user voices directly to review queues,
            automated sentiment tracking, and exportable reports.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#0B1E3B]">
                01. Structured Ratings and Automatic Sentiment Classification
              </h3>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Users rate products, courses, events, or services on a five-star
                scale alongside structured comments and concrete improvement
                suggestions. Ratings are automatically categorized as Positive
                (4–5 stars), Neutral (3 stars), or Negative (1–2 stars) on
                submission.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600">
              <span className="font-medium text-teal-700">
                4–5 Stars: Positive
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-medium text-amber-700">
                3 Stars: Neutral
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-medium text-red-700">
                1–2 Stars: Negative
              </span>
            </div>
          </div>

          <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-7">
            <h3 className="text-lg font-semibold text-[#0B1E3B]">
              02. Personal History & Full Ownership
            </h3>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Signed-in members review their past submissions, average ratings,
              and category trends inside a personal dashboard—with permission to
              edit or remove their own entries at any time.
            </p>
          </div>

          <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-7">
            <h3 className="text-lg font-semibold text-[#0B1E3B]">
              03. Role-Based Admin Oversight
            </h3>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Administrators authenticate through a dedicated console to search
              submissions by keyword or user, filter by category, star rating,
              and date range, inspect full comments, and export filtered CSV
              reports.
            </p>
          </div>

          <div className="md:col-span-7 bg-[#0B1E3B] text-white rounded-xl p-7 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">
                04. Live Chart.js Analytics Powered by Relational Queries
              </h3>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Dedicated Pie, Bar, Doughnut, and Line visualizations pull live
                aggregates directly from PostgreSQL—revealing category share,
                star-rating distribution, sentiment balance, and monthly
                submission volume without manual spreadsheets.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
              <span className="text-xs text-teal-300 font-medium">
                Protected administrator reporting suite
              </span>
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    user?.role === 'admin' ? '/analytics' : '/admin-login'
                  )
                }
                className="text-xs font-semibold text-white hover:text-teal-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>Open Admin Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Community Feedback Highlights */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1E3B]">
                Recent Feedback Submissions
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Latest entries recorded across products, services, education,
                and campus events.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/submit')}
              className="text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1E3B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Add your feedback</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="border border-slate-200 rounded-xl p-6 animate-pulse space-y-3"
                >
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-12 bg-slate-100 rounded w-full" />
                </div>
              ))}
            </div>
          ) : stats && stats.recentHighlights.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {stats.recentHighlights.map((item) => (
                <article
                  key={item.id}
                  className="border border-slate-200 rounded-xl p-6 bg-slate-50/40 hover:bg-white transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-slate-700 truncate">
                          {item.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.serviceName}</span>
                      </div>
                      <SentimentIndicator sentiment={item.sentiment} />
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-[#0B1E3B]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {item.comments}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                    <StarRatingDisplay rating={item.rating} />
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-medium text-slate-700">
                        {item.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm text-slate-600">
                No feedback submissions recorded yet. Be the first to share your
                experience.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* About Overview & Action Strip */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
        <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-teal-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Privacy-respecting role separation</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1E3B]">
              Ready to share feedback or inspect live organization trends?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Regular users manage their own feedback history securely, while
              verified administrators access organization-wide filters,
              Chart.js analytics, and downloadable reports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/submit')}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#0B1E3B] text-white hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Submit Feedback
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Learn About System
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
