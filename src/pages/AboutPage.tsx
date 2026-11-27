import React, { useState } from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import type { AppRoute } from '../components/Navbar.tsx';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

const ABOUT_IMAGE =
  '/src/assets/images/about_collaboration_review_1795786894577.jpg';

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const objectives = [
    'Provide an accessible, structured form for users to submit 1–5 star ratings, written comments, and improvement suggestions.',
    'Automatically classify every submission into Positive (4–5 stars), Neutral (3 stars), or Negative (1–2 stars) sentiment.',
    'Separate standard user accounts from administrative oversight using strict server-side role-based access control.',
    'Empower administrators with instant search, multi-criteria filtering, Chart.js analytics, and CSV report exports.',
  ];

  const techStack = [
    {
      layer: 'Frontend Interface',
      tools: 'React 19, TypeScript, Tailwind CSS v4, Chart.js (react-chartjs-2)',
      role: 'Responsive multi-page interface, interactive star rating widgets, and dynamic data charts.',
    },
    {
      layer: 'Backend API Server',
      tools: 'Node.js, Express.js, Express-Validator, bcryptjs',
      role: 'REST API endpoints, server-side input validation, password hashing, and CSV generation.',
    },
    {
      layer: 'Relational Database',
      tools: 'PostgreSQL (Cloud SQL), Drizzle ORM, node-postgres Pool',
      role: 'Normalized relational tables with foreign keys, parameterized queries, and live SQL aggregations.',
    },
    {
      layer: 'Authentication & Security',
      tools: 'Firebase Authentication, Server-Verified Bearer Sessions, RBAC Middleware',
      role: 'Protected routes, resource ownership verification, and dedicated administrator portal access.',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Header Banner */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-sm font-medium text-teal-700">
              About the Feedback Management System
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1E3B]">
              Designed for reliable feedback collection and actionable insight
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Organizations, educational institutions, and product teams rely on
              structured user feedback to evaluate service quality. The Feedback
              Management System replaces scattered forms and manual spreadsheets
              with one relational full-stack platform.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/submit')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#0B1E3B] transition-colors cursor-pointer"
              >
                <span>Submit Feedback</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="w-full h-72 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-[#0B1E3B]">
              {!imgFailed ? (
                <img
                  src={ABOUT_IMAGE}
                  alt="Leadership and quality assurance team reviewing customer and institutional feedback reports"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0B1E3B] to-[#1D4ED8] flex flex-col items-center justify-center p-8 text-white">
                  <Layers className="w-10 h-10 text-teal-300 mb-3" />
                  <p className="text-base font-semibold">
                    Full-Stack Architecture
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Objectives */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1E3B]">
              Core Project Objectives
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Every module is engineered around clarity for end users and
              analytical depth for administrators.
            </p>
          </div>
          <div className="lg:col-span-7 space-y-4">
            {objectives.map((obj, idx) => (
              <div
                key={obj}
                className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-4"
              >
                <span className="font-mono text-sm font-semibold text-teal-700 shrink-0 tabular-nums">
                  0{idx + 1}.
                </span>
                <p className="text-sm text-slate-700 leading-relaxed">{obj}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Technology Architecture Table */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1E3B]">
              Technologies Used
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Built as a cohesive full-stack TypeScript application with
              parameterized relational queries and live chart aggregation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {techStack.map((item) => (
              <div
                key={item.layer}
                className="border border-slate-200 rounded-xl p-6 bg-slate-50/50 space-y-2"
              >
                <h3 className="text-base font-semibold text-[#0B1E3B]">
                  {item.layer}
                </h3>
                <p className="text-xs font-mono text-blue-700">{item.tools}</p>
                <p className="text-sm text-slate-600 leading-relaxed pt-1">
                  {item.role}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sentiment Methodology */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h2 className="text-xl font-bold text-[#0B1E3B]">
            Automatic Sentiment Classification Methodology
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Sentiment is computed automatically on the server whenever feedback
            is created or edited, keeping dashboard counts and analytics charts
            consistently synchronized.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-5 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-sm font-semibold text-teal-700">Positive</p>
              <p className="mt-1 font-mono text-xs text-slate-600">
                4 or 5 Stars
              </p>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Indicates high satisfaction, reliable performance, and strong
                recommendation likelihood.
              </p>
            </div>
            <div className="p-5 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-sm font-semibold text-amber-700">Neutral</p>
              <p className="mt-1 font-mono text-xs text-slate-600">3 Stars</p>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Reflects mixed or adequate experiences with clear opportunities
                for incremental improvement.
              </p>
            </div>
            <div className="p-5 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-sm font-semibold text-red-700">Negative</p>
              <p className="mt-1 font-mono text-xs text-slate-600">
                1 or 2 Stars
              </p>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Flags service friction, defects, or unresolved pain points
                requiring prompt administrative review.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
